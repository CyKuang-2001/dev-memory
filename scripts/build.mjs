/**
 * 构建脚本。
 *
 * 客户端产物必须符合 dsh-web 的模块加载约定：
 *   window.__ModuleLoader__.load({ id: <包名>, factory: (require) => { ... } })
 * 平台预置模块（react、@deepseek-ai/cordis 等）通过注入的 require 解析。
 *
 * 步骤：
 *   1. esbuild 把 src/client/index.js 打成 CJS（React 等保持 external）
 *   2. 外面套一层 __ModuleLoader__ 工厂壳，写到 lib/client.js
 *   3. 宿主侧把 src/ 其余文件原样复制到 lib/
 */
import { build } from 'esbuild'
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'src')
const out = join(root, 'lib')
const tmp = join(root, '.client-build')

async function main() {
  const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  const pluginId = manifest.name
  if (!pluginId) throw new Error('package.json 缺少 name')

  if (existsSync(out)) await rm(out, { recursive: true, force: true })
  await mkdir(out, { recursive: true })
  await mkdir(tmp, { recursive: true })

  // 1) 客户端打成 CJS，平台预置模块保持 external
  const cjs = join(tmp, 'index.cjs')
  await build({
    entryPoints: [join(src, 'client/index.js')],
    outfile: cjs,
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2020',
    jsx: 'automatic',
    external: [
      'react', 'react/jsx-runtime', 'react-dom', 'react-dom/client',
      '@deepseek-ai/cordis', 'zod', '@tanstack/react-virtual',
    ],
    logLevel: 'info',
  })

  // 2) 套 __ModuleLoader__ 工厂壳
  const source = await readFile(cjs, 'utf8')
  const wrapped = [
    `window.__ModuleLoader__.load({ id: ${JSON.stringify(pluginId)}, factory: (require) => {`,
    'var module = { exports: {} }; var exports = module.exports;',
    source.replace(/\n?\/\/# sourceMappingURL=.*$/u, ''),
    'return module.exports; } });',
    '',
  ].join('\n')
  await writeFile(join(out, 'client.js'), wrapped)

  // 3) 宿主侧：复制 src（跳过 client/ 源目录，client.js 已单独产出）
  await cp(src, out, {
    recursive: true,
    filter: p => !p.includes(join(src, 'client')),
  })

  await rm(tmp, { recursive: true, force: true })
  console.log('build done → lib/index.js + lib/client.js (ModuleLoader 格式)')
}

main().catch(e => { console.error(e); process.exit(1) })
