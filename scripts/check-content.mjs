import { checkContent } from './content.mjs'

try {
  checkContent(process.argv.includes('--release'))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
