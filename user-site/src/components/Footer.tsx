export default function Footer() {
    return (
        <footer className="footer">
            <div className="footer-row">
                <svg className="secure-badge" viewBox="0 0 202 100" role="img" aria-label="Secure, SSL encryption">
                    <path d="M60 30h132a8 8 0 0 1 8 8v28H60z" fill="#3fae2a" />
                    <path d="M60 65h140v10a8 8 0 0 1-8 8H60z" fill="#3d3d3d" />
                    <path d="M44 2c12 10 26 13 42 14 2 40-8 66-42 82C10 82 0 56 2 16 18 15 32 12 44 2z" fill="#44b029" stroke="#d9f5d0" strokeWidth="4" />
                    <path d="M44 4c12 9 25 12 40 13 2 38-8 63-40 79z" fill="#2f8f1d" />
                    <path d="M25 50l15 15 25-32" fill="none" stroke="#fff" strokeWidth="11" />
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
