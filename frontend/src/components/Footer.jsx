function Footer() {
  return (
    <footer style={{ background: "var(--color-primario-oscuro)", color: "#dce2cf", padding: "32px 0" }}>
      <div className="contenedor">
        <strong style={{ color: "#fff", letterSpacing: "0.14em" }}>TRAMA</strong>
        <p style={{ margin: "8px 0 0", fontSize: 14 }}>
          © 2026 TRAMA · Proyecto de portfolio
        </p>
      </div>
    </footer>
  );
}

export default Footer;