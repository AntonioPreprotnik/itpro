// Before every Read: the big files may only be read in parts. Exit code 2 stops the tool and shows the text to Claude.
const input = JSON.parse(require('fs').readFileSync(0, 'utf8')).tool_input || {};
const file = String(input.file_path || '').replace(/\\/g, '/');
const big = /(^|\/)(design\.md|clients\.js|core\/[^/]+\.js|reference\/screens\.md|reference\/winbox\/winbox-lab\.js|GodotSharp\.xml)$/;
if (big.test(file) && !(input.limit > 0 && input.limit <= 200)) {
  console.error(file.split('/').pop() + ' is too big to read whole. Search in it, then read at most 200 lines with offset and limit.');
  process.exit(2);
}
