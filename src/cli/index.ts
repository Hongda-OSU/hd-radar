const USAGE = `Usage: radar <command>

Commands:
  run [--force]  Fetch, generate and build today's radar
  open           Open the built page in the default browser
  context        Refresh the project context from Notion
  week           Generate last week's themes`

const [command] = process.argv.slice(2)

switch (command) {
  case 'run':
  case 'open':
  case 'context':
  case 'week':
    console.error(`radar ${command}: not implemented yet`)
    process.exit(1)
  case undefined:
  case 'help':
  case '--help':
    console.log(USAGE)
    break
  default:
    console.error(`Unknown command: ${command}\n\n${USAGE}`)
    process.exit(1)
}
