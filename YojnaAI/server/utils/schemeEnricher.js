const fetch = require("node-fetch");

async function fetchFromMyScheme(schemeName) {
  try {
    const url = `https://api.myscheme.gov.in/search/v4/schemes?lang=en&q=${encodeURIComponent(schemeName)}&pageSize=5&pageNumber=1`;
    const res = await fetch(url, { timeout: 5000 });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.data?.hits?.[0] || null;
  } catch {
    return null; // always fail gracefully
  }
}

async function refreshAllSchemes(pool) {
  console.log("[Enricher] Starting scheme refresh...");
  const { rows } = await pool.query("SELECT * FROM schemes");
  let updated = 0;

  for (const scheme of rows) {
    const hit = await fetchFromMyScheme(scheme.name);
    if (hit) {
      await pool.query(`
        UPDATE schemes SET
          benefits = COALESCE($1, benefits),
          eligibility_rules = COALESCE($2, eligibility_rules),
          application_url = COALESCE($3, application_url),
          updated_at = NOW()
        WHERE id = $4
      `, [hit.benefit, hit.eligibilityCriteria, hit.schemeUrl, scheme.id]);

      await pool.query(`
        INSERT INTO scheme_freshness (scheme_id, last_verified, source_url)
        VALUES ($1, NOW(), $2)
        ON CONFLICT (scheme_id) DO UPDATE
        SET last_verified = NOW()
      `, [scheme.id, hit.schemeUrl || scheme.application_url]);

      updated++;
    }
    await new Promise(r => setTimeout(r, 500));
  }
  console.log(`[Enricher] Done. ${updated}/${rows.length} schemes refreshed.`);
}

module.exports = { refreshAllSchemes };
