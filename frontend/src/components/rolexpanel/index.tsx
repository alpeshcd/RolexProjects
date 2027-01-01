/**
 * Building blocks for the admin panel pages. Styles live in
 * src/assets/styles/rolexpanel.css (all classes start with "rp-").
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import classNames from 'classnames'
import { FaEye } from 'react-icons/fa'
import type { FormEvent, ReactNode } from 'react'

/* ---------- brand ---------- */

/** Text logo shown in the sidebar and on the sign-in page. */
export const RpWordmark = ({ className }: { className?: string }) => (
    <span className={classNames('rp-brand-word', className)}>
        R<b>O</b>LEX
    </span>
)

/* ---------- page ---------- */

export type Crumb = { label: string; to?: string }

/** Content header (upper-case title + breadcrumb) and the page body. */
export const RpPage = ({
    title,
    crumbs,
    children,
}: {
    title: ReactNode
    crumbs: Crumb[]
    children: ReactNode
}) => (
    <>
        <div className="rp-content-header">
            <div className="rp-container">
                <div className="rp-content-header-row">
                    <div>
                        <h1>{title}</h1>
                    </div>
                    <div>
                        <ol className="rp-breadcrumb">
                            <li>
                                <Link to="/home">Home</Link>
                            </li>
                            {crumbs.map((c, i) => (
                                <li
                                    key={i}
                                    className={
                                        i === crumbs.length - 1
                                            ? 'rp-active'
                                            : undefined
                                    }
                                >
                                    {c.to && i !== crumbs.length - 1 ? (
                                        <Link to={c.to}>{c.label}</Link>
                                    ) : (
                                        c.label
                                    )}
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
            </div>
        </div>
        <section className="rp-content">
            <div className="rp-container">{children}</div>
        </section>
    </>
)

/** A full-width row holding one card. */
export const RpRow = ({
    children,
    className,
}: {
    children: ReactNode
    className?: string
}) => <div className={classNames('rp-row', className)}>{children}</div>

export const RpCol = ({
    col = '12',
    children,
    className,
}: {
    col?: string
    children: ReactNode
    className?: string
}) => (
    <div
        className={classNames(
            col.split(' ').map((c) => `rp-col-${c}`),
            className,
        )}
    >
        {children}
    </div>
)

/* ---------- filter card ---------- */

export const RpFilterCard = ({
    children,
    onSubmit,
    bare,
    compact,
    className,
}: {
    children: ReactNode
    onSubmit?: () => void
    className?: string
    /** No inner 10px body padding (the reference's "card-content" filters). */
    bare?: boolean
    /** History filters: labels on an 18px line and 16px under the form. */
    compact?: boolean
}) => {
    const form = (
        <form
            onSubmit={(e: FormEvent) => {
                e.preventDefault()
                onSubmit?.()
            }}
        >
            <div className="rp-row">{children}</div>
        </form>
    )
    return (
        <RpRow>
            <RpCol col="12">
                <div
                    className={classNames(
                        'rp-card rp-filter',
                        compact && 'rp-filter-compact',
                        className,
                    )}
                >
                    {bare ? form : <div className="rp-card-body">{form}</div>}
                </div>
            </RpCol>
        </RpRow>
    )
}

/** A labelled control inside a filter card or a form card. */
export const RpField = ({
    label,
    col = 'md-2',
    group = false,
    hint,
    className,
    children,
}: {
    label: ReactNode
    col?: string
    /** wraps the control in a form-group (16px space below) */
    group?: boolean
    hint?: ReactNode
    className?: string
    children: ReactNode
}) => (
    <RpCol col={col} className={className}>
        <label className="rp-label">{label}</label>
        {hint ? <small className="rp-hint">{hint}</small> : null}
        {group ? <div className="rp-form-group">{children}</div> : children}
    </RpCol>
)

/** The teal SEARCH / REFRESH / RESET button of a filter card. */
export const RpFilterButton = ({
    col = 'md-2',
    children,
    onClick,
    type = 'submit',
    disabled,
    link,
}: {
    col?: string
    children: ReactNode
    onClick?: () => void
    type?: 'submit' | 'button'
    disabled?: boolean
    /** The reference draws some of these (Reset) as links: text sits at the top. */
    link?: boolean
}) => (
    <RpCol col={col}>
        <button
            type={type}
            className={`rp-btn rp-btn-success rp-btn-filter${link ? ' rp-btn-filter-link' : ''}`}
            onClick={onClick}
            disabled={disabled}
        >
            {children}
        </button>
    </RpCol>
)

/* ---------- form card ---------- */

/** Teal-headed card with a form, the fields in two columns and a footer button. */
export const RpFormCard = ({
    title,
    small,
    col = 'md-9',
    onSubmit,
    submitLabel = 'Add',
    submitting,
    footer,
    bodyClassName,
    spaced,
    raw,
    noBody,
    children,
}: {
    title: string
    small?: string
    col?: string
    onSubmit: () => void
    submitLabel?: string
    submitting?: boolean
    footer?: ReactNode
    bodyClassName?: string
    /** 16px under every field (the reference's "col-md-6 mb-3" forms). */
    spaced?: boolean
    /** Children already carry their own RpFormGroup / rp-row nesting. */
    raw?: boolean
    /** No card-body (no padding): the groups sit straight in the form. */
    noBody?: boolean
    children: ReactNode
}) => (
    <RpRow>
        <RpCol col={col}>
            <div className="rp-card">
                <div className="rp-card-header">
                    <h3 className="rp-card-title">
                        {title} {small ? <small>{small}</small> : null}
                    </h3>
                </div>
                <form
                    onSubmit={(e: FormEvent) => {
                        e.preventDefault()
                        onSubmit()
                    }}
                >
                    {noBody ? (
                        raw ? (
                            children
                        ) : (
                            <RpFormGroup>
                                <div className="rp-row">{children}</div>
                            </RpFormGroup>
                        )
                    ) : (
                        <div
                            className={classNames(
                                'rp-card-body',
                                spaced && 'rp-form-spaced',
                                bodyClassName,
                            )}
                        >
                            {raw ? (
                                children
                            ) : (
                                <RpFormGroup>
                                    <div className="rp-row">{children}</div>
                                </RpFormGroup>
                            )}
                        </div>
                    )}
                    <div className="rp-card-footer">
                        {footer ?? (
                            <button
                                type="submit"
                                className="rp-btn rp-btn-primary"
                                disabled={submitting}
                            >
                                {submitLabel}
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </RpCol>
    </RpRow>
)

/** A form-card field: label over a control, half width. */
export const RpFormField = ({
    label,
    col = 'md-6',
    hint,
    children,
}: {
    label: ReactNode
    col?: string
    hint?: ReactNode
    children: ReactNode
}) => (
    <RpField label={label} col={col} hint={hint}>
        {children}
    </RpField>
)

/** A Bootstrap form-group (16px under it) wrapping one or more rp-row lines. */
export const RpFormGroup = ({ children }: { children: ReactNode }) => (
    <div className="rp-form-group">{children}</div>
)

/* ---------- badges & small buttons ---------- */

export type Tone =
    | 'success'
    | 'danger'
    | 'warning'
    | 'info'
    | 'secondary'
    | 'primary'

export const RpBadge = ({
    tone,
    children,
}: {
    tone: Tone
    children: ReactNode
}) => <span className={`rp-badge rp-badge-${tone}`}>{children}</span>

/** Badge colour for a deposit / withdraw / account status word. */
export const statusTone = (status?: string | null): Tone => {
    const s = (status || '').toLowerCase()
    if (['approved', 'active', 'success', 'completed', 'verified'].includes(s))
        return 'success'
    if (
        [
            'rejected',
            'failed',
            'inactive',
            'cancelled',
            'canceled',
            'removed',
        ].includes(s)
    )
        return 'danger'
    if (['pending', 'disabled', 'hold'].includes(s)) return 'warning'
    if (['processing', 'in_process'].includes(s)) return 'info'
    return 'secondary'
}

export const RpStatusBadge = ({ status }: { status?: string | null }) => (
    <RpBadge tone={statusTone(status)}>
        {(status || '-').replace(/_/g, ' ')}
    </RpBadge>
)

/** Blue pill button with an eye icon ("Proof", "QR"). */
export const RpViewButton = ({
    children,
    onClick,
}: {
    children: ReactNode
    onClick?: () => void
}) => (
    <button type="button" className="rp-btn rp-btn-view" onClick={onClick}>
        <FaEye />
        {children}
    </button>
)

/* ---------- tables ---------- */

export type RpColumn<T> = {
    key: string
    title: ReactNode
    render?: (row: T, index: number) => ReactNode
    /** value used when the header is clicked to sort (DataTables look only) */
    sortValue?: (row: T) => string | number | null | undefined
    className?: string
    sortable?: boolean
}

/**
 * Bootstrap table in a white card. `dt` gives the DataTables look: sort
 * arrows in the header, a dark line under the table and the
 * "No data available in table" empty row.
 */
export const RpTable = <T,>({
    columns,
    rows,
    loading,
    dt = true,
    hover = true,
    emptyText,
    rowKey,
    footerRow,
    pageSize = 0,
    info = false,
    rowClassName,
    className,
    footer,
    footerBar,
}: {
    columns: RpColumn<T>[]
    rows: T[]
    loading?: boolean
    dt?: boolean
    hover?: boolean
    emptyText?: string
    rowKey?: (row: T, index: number) => string | number
    footerRow?: ReactNode
    /** rows per page; 0 shows every row */
    pageSize?: number
    /** show "Showing x to y of z entries" under the table */
    info?: boolean
    rowClassName?: (row: T) => string | undefined
    /** extra class on the <table> */
    className?: string
    /** content of a card footer under the table (replaces the built-in pager) */
    footer?: ReactNode
    /** always draw the grey card footer (the reference's pager area), even on one page */
    footerBar?: boolean
}) => {
    const [sort, setSort] = useState<{
        key: string
        dir: 'asc' | 'desc'
    } | null>(dt && columns[0] ? { key: columns[0].key, dir: 'asc' } : null)
    const [page, setPage] = useState(0)

    useEffect(() => setPage(0), [rows])

    const sorted = useMemo(() => {
        if (!dt || !sort) return rows
        const col = columns.find((c) => c.key === sort.key)
        if (!col?.sortValue) return rows
        const copy = [...rows]
        copy.sort((a, b) => {
            const va = col.sortValue!(a)
            const vb = col.sortValue!(b)
            if (va == null && vb == null) return 0
            if (va == null) return 1
            if (vb == null) return -1
            const r =
                typeof va === 'number' && typeof vb === 'number'
                    ? va - vb
                    : String(va).localeCompare(String(vb), undefined, {
                          numeric: true,
                      })
            return sort.dir === 'asc' ? r : -r
        })
        return copy
    }, [rows, sort, columns, dt])

    const pages =
        pageSize > 0 ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1
    const visible =
        pageSize > 0
            ? sorted.slice(page * pageSize, page * pageSize + pageSize)
            : sorted
    const empty =
        emptyText ?? (dt ? 'No data available in table' : 'No Data Found')

    const onSort = (c: RpColumn<T>) => {
        if (!dt || c.sortable === false) return
        setSort((s) =>
            s && s.key === c.key
                ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' }
                : { key: c.key, dir: 'asc' },
        )
    }

    return (
        <RpRow>
            <RpCol col="12">
                <div className="rp-card">
                    <div className="rp-card-body rp-p-0 rp-table-responsive">
                        <table
                            className={classNames('rp-table', className, {
                                'rp-dt': dt,
                                'rp-hover': hover,
                            })}
                        >
                            <thead>
                                <tr>
                                    {columns.map((c) => (
                                        <th
                                            key={c.key}
                                            onClick={() => onSort(c)}
                                            className={classNames(c.className, {
                                                'rp-sort':
                                                    dt && c.sortable !== false,
                                                'rp-sort-asc':
                                                    dt &&
                                                    sort?.key === c.key &&
                                                    sort.dir === 'asc',
                                                'rp-sort-desc':
                                                    dt &&
                                                    sort?.key === c.key &&
                                                    sort.dir === 'desc',
                                            })}
                                        >
                                            {c.title}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan={columns.length}
                                            className={
                                                dt
                                                    ? 'rp-empty'
                                                    : 'rp-empty-left'
                                            }
                                        >
                                            Loading...
                                        </td>
                                    </tr>
                                ) : visible.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={columns.length}
                                            className={
                                                dt
                                                    ? 'rp-empty'
                                                    : 'rp-empty-left'
                                            }
                                        >
                                            {empty}
                                        </td>
                                    </tr>
                                ) : (
                                    visible.map((row, i) => (
                                        <tr
                                            key={rowKey ? rowKey(row, i) : i}
                                            className={rowClassName?.(row)}
                                        >
                                            {columns.map((c) => (
                                                <td
                                                    key={c.key}
                                                    className={c.className}
                                                >
                                                    {c.render
                                                        ? c.render(
                                                              row,
                                                              page * pageSize +
                                                                  i,
                                                          )
                                                        : String(
                                                              (
                                                                  row as Record<
                                                                      string,
                                                                      unknown
                                                                  >
                                                              )[c.key] ?? '',
                                                          )}
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                            {footerRow ? <tfoot>{footerRow}</tfoot> : null}
                        </table>
                        {info ? (
                            <div className="rp-table-info">
                                Showing{' '}
                                {sorted.length ? page * pageSize + 1 : 0} to{' '}
                                {pageSize > 0
                                    ? Math.min(
                                          sorted.length,
                                          (page + 1) * pageSize,
                                      )
                                    : sorted.length}{' '}
                                of {sorted.length} entries
                            </div>
                        ) : null}
                    </div>
                    {footer ? (
                        <div className="rp-card-footer">{footer}</div>
                    ) : (pageSize > 0 && sorted.length > pageSize) ||
                      footerBar ? (
                        <div className="rp-card-footer rp-pager">
                            {pageSize > 0 && sorted.length > pageSize ? (
                                <RpPager
                                    canPrev={page > 0}
                                    canNext={page < pages - 1}
                                    onPrev={() => setPage((p) => p - 1)}
                                    onNext={() => setPage((p) => p + 1)}
                                />
                            ) : null}
                        </div>
                    ) : null}
                </div>
            </RpCol>
        </RpRow>
    )
}

/** « Previous / Next » links. */
export const RpPager = ({
    canPrev,
    canNext,
    onPrev,
    onNext,
}: {
    canPrev: boolean
    canNext: boolean
    onPrev: () => void
    onNext: () => void
}) => (
    <ul className="rp-pagination">
        <li>
            <button
                type="button"
                className="rp-page-link"
                disabled={!canPrev}
                onClick={onPrev}
            >
                « Previous
            </button>
        </li>
        <li>
            <button
                type="button"
                className="rp-page-link"
                disabled={!canNext}
                onClick={onNext}
            >
                Next »
            </button>
        </li>
    </ul>
)

/* ---------- modal ---------- */

export const RpModal = ({
    open,
    title,
    onClose,
    children,
    footer,
    width,
}: {
    open: boolean
    title: ReactNode
    onClose: () => void
    children: ReactNode
    footer?: ReactNode
    width?: number
}) => {
    useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open, onClose])

    if (!open) return null
    return (
        <>
            <div className="rp-modal-backdrop" />
            <div
                className="rp-modal"
                onMouseDown={(e) => e.target === e.currentTarget && onClose()}
            >
                <div
                    className="rp-modal-dialog"
                    style={width ? { maxWidth: width } : undefined}
                >
                    <div className="rp-modal-content">
                        <div className="rp-modal-header">
                            <h5 className="rp-modal-title">{title}</h5>
                            <button
                                type="button"
                                className="rp-modal-close"
                                onClick={onClose}
                                aria-label="Close"
                            >
                                ×
                            </button>
                        </div>
                        <div className="rp-modal-body">{children}</div>
                        {footer ? (
                            <div className="rp-modal-footer">{footer}</div>
                        ) : null}
                    </div>
                </div>
            </div>
        </>
    )
}

/* ---------- formatting ---------- */

/** 01-01-2027 03:42:16 PM style used in the tables. */
export const fmtDateTime = (value?: string | null) => {
    if (!value) return '-'
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return value
    const p = (n: number) => String(n).padStart(2, '0')
    let h = d.getHours()
    const ampm = h >= 12 ? 'PM' : 'AM'
    h = h % 12 || 12
    return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(h)}:${p(d.getMinutes())}:${p(d.getSeconds())} ${ampm}`
}

/** 01/01/2027 02:47:37 PM style used on the account statement. */
export const fmtSlashDateTime = (value?: string | null) =>
    fmtDateTime(value).replace(/^(\d\d)-(\d\d)-(\d{4})/, '$1/$2/$3')

/** Indian digit grouping: 2,21,333 */
export const fmtIndian = (val?: number | string | null) => {
    if (val === undefined || val === null || val === '') return '0'
    const n = Number(val)
    return Number.isNaN(n) ? String(val) : n.toLocaleString('en-IN')
}
