import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

export function check(paths) {
  const seen = new Map(), findings = [], checked = new Set();
  for (const path of new Set(paths)) {
    let prefix = '';
    const parts = path.split('/');
    for (const [i, name] of parts.entries()) {
      prefix = prefix ? prefix + '/' + name : name;
      const kind = i === parts.length - 1 ? 'file' : 'directory';
      if (checked.has(kind + ':' + prefix)) continue;
      checked.add(kind + ':' + prefix);
      const flag = (rule, extra = {}) => findings.push({rule, path: prefix, ...extra});
      if (/[<>:"\\|?*\x00-\x1f]/u.test(name)) flag('invalid-character');
      if (/[. ]$/.test(name)) flag('trailing-dot-or-space');
      if (/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³]) *(?:\.|$)/i.test(name))
        flag('reserved-device');
      if (name.length > 255) flag('long-component');
      const key = prefix.normalize('NFC').toLowerCase().split('/').map(s => s.replace(/[ .]+$/,'')).join('/');
      const prior = seen.get(key);
      if (!prior) seen.set(key, {path:prefix, kind});
      else flag(prior.kind === kind ? 'name-collision' : 'file-directory-conflict', {other:prior.path});
    }
  }
  return findings;
}

export function scan(cwd) {
  const bytes = execFileSync('git',['ls-files','--cached','--full-name','-z','--',':/'],
    {cwd, maxBuffer:128*1024*1024, stdio:['ignore','pipe','pipe']});
  const paths = new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes).split('\0').filter(Boolean);
  return {files:new Set(paths).size, findings:check(paths)};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  try {
    if (args.includes('--help')) console.log('node caseharbor.mjs [--json] [repository]');
    else {
      const dirs = args.filter(a => a !== '--json');
      if (dirs.length > 1 || dirs[0]?.startsWith('-')) throw Error('Invalid arguments. Try --help');
      const report = scan(dirs[0] || '.');
      if (args.includes('--json')) console.log(JSON.stringify(report,null,2));
      else {
        for (const {rule,path,other} of report.findings)
          console.log(rule, JSON.stringify(path), other ? 'vs ' + JSON.stringify(other) : '');
        console.log(report.files, 'tracked paths,', report.findings.length, 'findings');
      }
      process.exitCode = report.findings.length ? 1 : 0;
    }
  } catch (error) {
    console.error('CaseHarbor:',error.message);
    process.exitCode = 2;
  }
}
