"use client"

import {
  addReport as addLocalReport,
  getReports as getLocalReports,
  removeReport as removeLocalReport,
  updateReportStatus as updateLocalReportStatus,
} from "./reports-service"

export type Category = "pothole" | "garbage" | "other"
export type Status = "open" | "in_progress" | "resolved"

export type Report = {
  id: string
  title: string
  description: string
  category: Category
  status: Status
  autoCategorized?: boolean
  imageUrl?: string
  lat: number
  lng: number
  createdAt: string
}

export type ReportFilters = {
  category?: Category | "all"
  status?: Status | "all"
  sinceDays?: number
  search?: string
  limit?: number
}

const API_BASE = "http://localhost:8080"

function qs(params: Record<string, any>) {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue
    sp.append(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ""
}

function mapLocalReport(r: Awaited<ReturnType<typeof getLocalReports>>[number]): Report {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    status: r.status,
    autoCategorized: r.autoCategorized,
    imageUrl: typeof r.image === "string" && r.image ? r.image : undefined,
    lat: r.lat,
    lng: r.lng,
    createdAt: r.createdAt,
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "")
    reader.onerror = () => resolve("")
    reader.readAsDataURL(file)
  })
}

export async function fetchReports(filters: ReportFilters = {}): Promise<Report[]> {
  try {
    const res = await fetch(`${API_BASE}/api/reports${qs(filters)}`, { cache: "no-store" })
    if (!res.ok) throw new Error("Failed to fetch reports")
    return await res.json()
  } catch {
    const all = (await getLocalReports()).map(mapLocalReport)
    const sinceMs = filters.sinceDays ? Date.now() - filters.sinceDays * 24 * 60 * 60 * 1000 : null
    const q = filters.search?.trim().toLowerCase()
    const filtered = all.filter((r) => {
      if (filters.category && filters.category !== "all" && r.category !== filters.category) return false
      if (filters.status && filters.status !== "all" && r.status !== filters.status) return false
      if (sinceMs && new Date(r.createdAt).getTime() < sinceMs) return false
      if (q && !r.title.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q)) return false
      return true
    })
    return typeof filters.limit === "number" ? filtered.slice(0, filters.limit) : filtered
  }
}

export async function createReport(input: {
  title: string
  description: string
  lat: number
  lng: number
  image: File
  mode: "auto" | "manual"
  category?: Category
}): Promise<Report> {
  const fd = new FormData()
  fd.append("title", input.title || "Issue report")
  fd.append("description", input.description || "")
  fd.append("lat", String(input.lat))
  fd.append("lng", String(input.lng))
  fd.append("mode", input.mode)
  if (input.mode === "manual" && input.category) fd.append("category", input.category)
  fd.append("image", input.image)

  try {
    const res = await fetch(`${API_BASE}/api/reports`, {
      method: "POST",
      body: fd,
    })
    if (!res.ok) throw new Error(await res.text())
    return await res.json()
  } catch (err) {
    if (!(err instanceof TypeError)) throw err
    const imageUrl = await fileToDataUrl(input.image)
    const saved = await addLocalReport({
      title: input.title || "Issue report",
      description: input.description || "",
      category: input.category || "other",
      autoCategorized: input.mode === "auto",
      lat: input.lat,
      lng: input.lng,
      image: imageUrl,
    })
    return mapLocalReport(saved)
  }
}

export async function updateReportStatus(id: string, status: Status): Promise<Report> {
  const token = getToken()
  if (!token) {
    await updateLocalReportStatus(id, status)
    const found = (await getLocalReports()).find((r) => r.id === id)
    if (!found) throw new Error("Not authenticated")
    return mapLocalReport(found)
  }
  try {
    const res = await fetch(`${API_BASE}/api/reports/${id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    })
    if (!res.ok) throw new Error(await res.text())
    return await res.json()
  } catch (err) {
    if (!(err instanceof TypeError)) throw err
    await updateLocalReportStatus(id, status)
    const found = (await getLocalReports()).find((r) => r.id === id)
    if (!found) throw err
    return mapLocalReport(found)
  }
}

export async function deleteReport(id: string): Promise<void> {
  const token = getToken()
  if (!token) {
    await removeLocalReport(id)
    return
  }
  try {
    const res = await fetch(`${API_BASE}/api/reports/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    if (!res.ok) throw new Error(await res.text())
  } catch (err) {
    if (!(err instanceof TypeError)) throw err
    await removeLocalReport(id)
  }
}

export type HeatmapPoint = {
  id: string
  category: Category
  status: Status
  lat: number
  lng: number
  createdAt: string
}

export async function fetchHeatmap(bbox?: [number, number, number, number]): Promise<HeatmapPoint[]> {
  const params: Record<string, any> = {}
  if (bbox) params.bbox = bbox.join(",")
  const res = await fetch(`${API_BASE}/api/reports/heatmap${qs(params)}`, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to fetch heatmap")
  return res.json()
}

export async function adminLogin(email: string, password: string): Promise<string> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) throw new Error(await res.text())
  const data = await res.json()
  const token = data.token as string
  setToken(token)
  return token
}

const TOKEN_KEY = "sci_admin_token"

export function getToken(): string | null {
  if (typeof localStorage === "undefined") return null
  return localStorage.getItem(TOKEN_KEY)
}

function setToken(token: string) {
  if (typeof localStorage === "undefined") return
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  if (typeof localStorage === "undefined") return
  localStorage.removeItem(TOKEN_KEY)
}
