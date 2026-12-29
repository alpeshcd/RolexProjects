// Holds a list's place while its data is on the way
export default function ListLoader({ label }: { label: string }) {
    return <div className="list-loader" role="status" aria-label={label}><i /></div>
}
