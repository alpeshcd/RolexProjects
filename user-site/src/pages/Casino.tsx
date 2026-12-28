import { useSearchParams } from 'react-router-dom'
import CasinoLobby from '../components/CasinoLobby'
import { usePageTitle } from '../components/Layout'
import { PREDIX } from '../lib/nav'

export default function Casino() {
    const [params] = useSearchParams()
    usePageTitle(params.get('provider')?.toUpperCase() === PREDIX ? 'Predix' : 'Casino')
    return <CasinoLobby />
}
