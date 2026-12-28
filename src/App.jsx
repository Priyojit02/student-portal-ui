import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  API_URL,
  createStudent,
  deleteStudent,
  fetchStudents,
  getGrade,
  updateStudent,
} from './api.js'

const EMPTY_FORM = {
  student_id: '',
  id: '',
  name: '',
  age: '',
  department: '',
  gpa: '',
  enrolled: '1',
  email: '',
}

function gradeClass(grade) {
  if (grade === 'A+') return 'grade-badge grade-Aplus'
  if (grade === 'A') return 'grade-badge grade-A'
  if (grade === 'B') return 'grade-badge grade-B'
  return 'grade-badge grade-F'
}

export default function App() {
  const [students, setStudents] = useState([])
  const [totalStudents, setTotalStudents] = useState(0)
  const [loading, setLoading] = useState(true)
  const [slowLoad, setSlowLoad] = useState(false)
  const [error, setError] = useState('')
  const [apiStatus, setApiStatus] = useState('checking')

  // Filters, sorting, pagination
  const [departmentInput, setDepartmentInput] = useState('')
  const [department, setDepartment] = useState('')
  const [sortBy, setSortBy] = useState('')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(5)

  // Modal state
  const [modalMode, setModalMode] = useState(null) // 'create' | 'edit' | null
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Toast
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  // Debounce department search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDepartment(departmentInput)
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [departmentInput])

  // Escape key closes modals
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setModalMode(null)
        setDeleteTarget(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const loadStudents = useCallback(async () => {
    setLoading(true)
    setError('')
    setSlowLoad(false)
    const slowTimer = setTimeout(() => setSlowLoad(true), 3000)

    try {
      const data = await fetchStudents({ department, sortBy, order, page, limit })
      setStudents(data.students || [])
      setTotalStudents(data.total_students ?? 0)
      setApiStatus('online')
    } catch (err) {
      setError(err.message || 'Could not reach the API')
      setApiStatus('error')
    } finally {
      clearTimeout(slowTimer)
      setLoading(false)
      setSlowLoad(false)
    }
  }, [department, sortBy, order, page, limit])

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  const totalPages = Math.max(1, Math.ceil(totalStudents / limit))

  const stats = useMemo(() => {
    const enrolledCount = students.filter((s) => Number(s.enrolled) === 1).length
    const avgGpa =
      students.length > 0
        ? (students.reduce((sum, s) => sum + Number(s.gpa || 0), 0) / students.length).toFixed(2)
        : '—'
    return { enrolledCount, avgGpa }
  }, [students])

  const openCreateModal = () => {
    setForm(EMPTY_FORM)
    setFormError('')
    setModalMode('create')
  }

  const openEditModal = (student) => {
    setForm({
      student_id: student.student_id,
      id: String(student.id ?? ''),
      name: student.name ?? '',
      age: String(student.age ?? ''),
      department: student.department ?? '',
      gpa: String(student.gpa ?? ''),
      enrolled: String(student.enrolled ?? 1),
      email: student.email ?? '',
    })
    setFormError('')
    setModalMode('edit')
  }

  const handleFieldChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)

    try {
      const payload = {
        id: Number(form.id),
        name: form.name.trim(),
        age: Number(form.age),
        department: form.department.trim(),
        gpa: Number(form.gpa),
        enrolled: Number(form.enrolled),
        email: form.email.trim(),
      }

      if (modalMode === 'create') {
        await createStudent({
          student_id: form.student_id.trim(),
          ...payload,
        })
        showToast(`Student ${form.student_id.trim()} created`)
      } else {
        await updateStudent(form.student_id, payload)
        showToast(`Student ${form.student_id} updated`)
      }

      setModalMode(null)
      await loadStudents()
    } catch (err) {
      setFormError(err.message || 'Failed to save student')
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteStudent(deleteTarget.student_id)
      showToast(`Student ${deleteTarget.student_id} deleted`)
      setDeleteTarget(null)
      if (students.length === 1 && page > 1) {
        setPage((p) => p - 1)
      } else {
        await loadStudents()
      }
    } catch (err) {
      showToast(err.message || 'Failed to delete student', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const handleResetFilters = () => {
    setDepartmentInput('')
    setDepartment('')
    setSortBy('')
    setOrder('desc')
    setPage(1)
  }

  return (
    <div className="page">
      <header className="header">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <h1>Student Portal</h1>
            <p className="subtitle">
              <span className={`dot ${apiStatus}`} aria-hidden="true" />
              <span>
                {apiStatus === 'online'
                  ? 'API Connected'
                  : apiStatus === 'error'
                    ? 'API Unreachable'
                    : 'Connecting…'}
              </span>
              <span>•</span>
              <a href={`${API_URL}/docs`} target="_blank" rel="noreferrer">
                Swagger Docs
              </a>
            </p>
          </div>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={loadStudents}>
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            + Add Student
          </button>
        </div>
      </header>

      <section className="stats" aria-label="Summary">
        <div className="stat-card">
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{totalStudents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Enrolled (this page)</div>
          <div className="stat-value">{stats.enrolledCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg GPA (this page)</div>
          <div className="stat-value">{stats.avgGpa}</div>
        </div>
      </section>

      <main className="panel">
        <div className="controls">
          <input
            type="text"
            className="input search-input"
            placeholder="Filter by department (e.g. Data Science)…"
            value={departmentInput}
            onChange={(e) => setDepartmentInput(e.target.value)}
            aria-label="Filter by department"
          />
          <select
            className="select"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value)
              setPage(1)
            }}
            aria-label="Sort by"
          >
            <option value="">Sort: Default (ID)</option>
            <option value="gpa">Sort: GPA</option>
            <option value="age">Sort: Age</option>
            <option value="name">Sort: Name</option>
          </select>
          <select
            className="select"
            value={order}
            onChange={(e) => {
              setOrder(e.target.value)
              setPage(1)
            }}
            disabled={!sortBy}
            aria-label="Sort order"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
          <select
            className="select"
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value))
              setPage(1)
            }}
            aria-label="Rows per page"
          >
            <option value={2}>2 / page</option>
            <option value={5}>5 / page</option>
            <option value={10}>10 / page</option>
          </select>
          {(departmentInput || sortBy) && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
              Reset
            </button>
          )}
        </div>

        {error && <div className="alert">{error}</div>}

        {loading ? (
          <div className="state">
            <div className="spinner" />
            <h3>Loading students…</h3>
            {slowLoad && (
              <p>Your free Render backend may be waking up from sleep — this can take ~30 seconds.</p>
            )}
          </div>
        ) : students.length === 0 ? (
          <div className="state">
            <h3>No students found</h3>
            <p>
              {department
                ? `No records matched department "${department}".`
                : 'Your database is empty right now. Add your first student to get started.'}
            </p>
            {department ? (
              <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
                Clear filter
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                + Add First Student
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Student</th>
                  <th>Department</th>
                  <th>Age</th>
                  <th>GPA &amp; Grade</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const grade = student.grade || getGrade(student.gpa)
                  return (
                    <tr key={student.student_id}>
                      <td className="id-cell">{student.student_id}</td>
                      <td>
                        <div className="student-name">{student.name}</div>
                        <div className="student-email">{student.email}</div>
                      </td>
                      <td>
                        <span className="pill">{student.department}</span>
                      </td>
                      <td>{student.age}</td>
                      <td>
                        <span className="gpa-wrap">
                          {Number(student.gpa).toFixed(2)}
                          <span className={gradeClass(grade)}>{grade}</span>
                        </span>
                      </td>
                      <td>
                        <span
                          className={`pill ${Number(student.enrolled) === 1 ? 'pill-yes' : 'pill-no'}`}
                        >
                          {Number(student.enrolled) === 1 ? 'Enrolled' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(student)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost-danger btn-sm"
                            onClick={() => setDeleteTarget(student)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination">
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong> • {totalStudents} total
          </span>
          <div className="pagination-buttons">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </main>

      {modalMode && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalMode(null)
          }}
        >
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-header">
              <h2 id="modal-title">
                {modalMode === 'create' ? 'Add New Student' : `Edit ${form.student_id}`}
              </h2>
              <button
                type="button"
                className="close-btn"
                onClick={() => setModalMode(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && <div className="form-error">{formError}</div>}
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="student_id">Student ID</label>
                    <input
                      id="student_id"
                      className="input"
                      required
                      disabled={modalMode === 'edit'}
                      placeholder="S001"
                      value={form.student_id}
                      onChange={handleFieldChange('student_id')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="id">Numeric ID</label>
                    <input
                      id="id"
                      type="number"
                      min="1"
                      required
                      className="input"
                      placeholder="1"
                      value={form.id}
                      onChange={handleFieldChange('id')}
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="name">Full Name</label>
                    <input
                      id="name"
                      className="input"
                      required
                      minLength={2}
                      maxLength={50}
                      placeholder="Priyojit Ghosh"
                      value={form.name}
                      onChange={handleFieldChange('name')}
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="email">Email</label>
                    <input
                      id="email"
                      type="email"
                      className="input"
                      required
                      placeholder="priyojit@example.com"
                      value={form.email}
                      onChange={handleFieldChange('email')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="department">Department</label>
                    <input
                      id="department"
                      className="input"
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="Data Science"
                      value={form.department}
                      onChange={handleFieldChange('department')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="age">Age</label>
                    <input
                      id="age"
                      type="number"
                      min="1"
                      max="100"
                      required
                      className="input"
                      placeholder="24"
                      value={form.age}
                      onChange={handleFieldChange('age')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="gpa">GPA (0 – 4)</label>
                    <input
                      id="gpa"
                      type="number"
                      step="0.01"
                      min="0"
                      max="4"
                      required
                      className="input"
                      placeholder="3.9"
                      value={form.gpa}
                      onChange={handleFieldChange('gpa')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="enrolled">Status</label>
                    <select
                      id="enrolled"
                      className="select"
                      value={form.enrolled}
                      onChange={handleFieldChange('enrolled')}
                    >
                      <option value="1">Enrolled</option>
                      <option value="0">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalMode(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting
                    ? 'Saving…'
                    : modalMode === 'create'
                      ? 'Create Student'
                      : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null)
          }}
        >
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="delete-title">
            <div className="modal-header">
              <h2 id="delete-title">Delete Student</h2>
              <button
                type="button"
                className="close-btn"
                onClick={() => setDeleteTarget(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p style={{ margin: 0, fontSize: 14, color: '#334155', lineHeight: 1.55 }}>
                Are you sure you want to delete <strong>{deleteTarget.name}</strong> (
                <code>{deleteTarget.student_id}</code>)? This removes the record from PostgreSQL.
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type === 'error' ? 'error' : ''}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  )
}
