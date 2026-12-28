export const API_URL = (
  import.meta.env.VITE_API_URL || 'https://fastapi-project-y054.onrender.com'
).replace(/\/+$/, '')

function extractErrorMessage(data, fallback) {
  if (!data) return fallback
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.detail)) {
    return data.detail
      .map((item) => {
        const field = Array.isArray(item.loc) ? item.loc.slice(1).join('.') : ''
        return field ? `${field}: ${item.msg}` : item.msg
      })
      .join(' • ')
  }
  return fallback
}

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(extractErrorMessage(data, `Request failed (${res.status})`))
  }
  return data
}

export function fetchStudents({ department, sortBy, order, page, limit }) {
  const params = new URLSearchParams()
  if (department && department.trim()) params.set('department', department.trim())
  if (sortBy) params.set('sort_by', sortBy)
  if (order) params.set('order', order)
  params.set('page', String(page))
  params.set('limit', String(limit))
  return request(`/students?${params.toString()}`)
}

export function createStudent(payload) {
  return request('/CreateStudent', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateStudent(studentId, payload) {
  return request(`/UpdateStudent/${encodeURIComponent(studentId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteStudent(studentId) {
  return request(`/DeleteStudent/${encodeURIComponent(studentId)}`, {
    method: 'DELETE',
  })
}

export function getGrade(gpa) {
  const n = Number(gpa)
  if (n >= 3.85) return 'A+'
  if (n >= 3.8) return 'A'
  if (n >= 3.5) return 'B'
  return 'F'
}
