// Gera db/supabase_schema.sql a partir de src/config/esquemaPostgres.sql (a fonte única do esquema).
// Uso: npm run esquema:exportar
const fs = require('fs')
const path = require('path')

const ORIGEM = path.resolve(__dirname, '../src/config/esquemaPostgres.sql')
const DESTINO = path.resolve(__dirname, '../../db/supabase_schema.sql')

const CABECALHO = `-- ============================================================================
-- DailyMind: esquema do banco para o Supabase (PostgreSQL)
-- Para rodar manualmente: Supabase > SQL Editor > cole este arquivo > Run.
-- A API também aplica este mesmo esquema sozinha a cada início (iniciarBanco.js).
-- Arquivo gerado por "npm run esquema:exportar"; edite api/src/config/esquemaPostgres.sql.
-- ============================================================================

`

function conteudoEsperado() {
  return CABECALHO + fs.readFileSync(ORIGEM, 'utf8').replace(/\r\n/g, '\n')
}

if (require.main === module) {
  fs.writeFileSync(DESTINO, conteudoEsperado())
  console.log(`Esquema exportado para ${path.relative(process.cwd(), DESTINO)}`)
}

module.exports = { conteudoEsperado, DESTINO }
