export default function Footer() {
    return (
        <footer className="footer">
            <div className="footer-row">
                <svg className="secure-badge" viewBox="0 0 202 100" role="img" aria-label="Secure, SSL encryption">
                    <defs>
                        <linearGradient id="secure-bar" x2="0" y2="1"><stop stopColor="#7cc83e" /><stop offset="1" stopColor="#3f9c1f" /></linearGradient>
                        <linearGradient id="secure-shield" x2="0" y2="1"><stop stopColor="#a2d646" /><stop offset="1" stopColor="#1f8a16" /></linearGradient>
                    </defs>
                    <path d="M60 30h136a6 6 0 0 1 6 6v30H60z" fill="url(#secure-bar)" />
                    <path d="M60 65h142v12a6 6 0 0 1-6 6H60z" fill="#454545" />
                    <path d="M44 0c12 10 26 14 44 15 2 41-8 68-44 85C8 83-2 56 0 15 18 14 32 10 44 0z" fill="url(#secure-shield)" />
                    <path d="M44 5c11 9 24 13 40 14 1 37-8 61-40 76C12 80 3 56 4 19 20 18 33 14 44 5z" fill="none" stroke="#fff" strokeWidth="2.5" />
                    <path d="M26 51l13 14 27-28" fill="none" stroke="#fff" strokeWidth="10" />
                    <text x="96" y="58" fill="#fff" fontSize="27" fontWeight="700" textLength="90" lengthAdjust="spacingAndGlyphs">SECURE</text>
                    <text x="96" y="79" fill="#fff" fontSize="13" textLength="90" lengthAdjust="spacingAndGlyphs">SSL ENCRYPTION</text>
                </svg>
                <div className="footer-safe">
                    <b>100% SAFE</b>
                    <p>Protected connection and encrypted data.</p>
                </div>
            </div>
            <div className="footer-marks">
                <span className="footer-age" title="Only for players aged 18 and over">18+</span>
                <a href="https://www.gamcare.org.uk/" target="_blank" rel="noopener noreferrer" title="GamCare: free help with problem gambling">
                    <b>Gam</b>Care
                </a>
                <a href="https://www.gamblingtherapy.org/" target="_blank" rel="noopener noreferrer" title="Gambling Therapy: free online support">
                    <b>gt</b>
                </a>
            </div>
            <p className="footer-copy">© Copyright {new Date().getFullYear()}. All Rights Reserved.</p>
        </footer>
    )
}
