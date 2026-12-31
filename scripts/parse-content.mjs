export function parseBlocks(markdown) {
  const lines = markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')
  const blocks = []
  for (let i = 0; i < lines.length; i++) {
    const fence = /^ {0,3}(`{3,}|~{3,})/.exec(lines[i])?.[1]
    if (!fence) continue
    const json = lines[i] === '```json'
    const start = ++i
    const close = new RegExp('^ {0,3}' + fence[0] + '{' + fence.length + ',}\\s*$')
    while (i < lines.length && !(json ? lines[i] === '```' : close.test(lines[i]))) i++
    if (!json) continue

    const label = 'CONTENT.md block ' + (blocks.length + 1)
    if (i === lines.length) throw new Error(label + ', line ' + start + ': unclosed JSON fence')
    const source = lines.slice(start, i).join('\n')
    try {
      blocks.push({ record: JSON.parse(source), location: label + ', opening line ' + start })
    } catch (error) {
      const offset = /position (\d+)/.exec(error.message)?.[1]
      const line = start + source.slice(0, Number(offset ?? source.length)).split('\n').length
      throw new Error(label + ', line ' + line + ': malformed JSON')
    }
  }
  return blocks
}
