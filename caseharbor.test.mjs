import test from 'node:test';
import assert from 'node:assert/strict';
import {check,scan} from './caseharbor.mjs';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

for (const [rule,...paths] of [
  ['name-collision','Icon.png','icon.png'],
  ['name-collision','Код/a','код/b'],
  ['name-collision','é.txt','e\u0301.txt'],
  ['file-directory-conflict','Data','data/x'],
  ['file-directory-conflict','data/x','Data'],
  ['invalid-character','a\nb'],
  ['reserved-device','aux.txt'],
  ['reserved-device','LPT².log'],
  ['trailing-dot-or-space','foo./x'],
  ['long-component','a'.repeat(256)]
]) test(JSON.stringify(paths).slice(0,60),()=>assert.deepEqual(check(paths).map(f=>f.rule),[rule]));
test('ordinary names and shared directories',()=>{
  assert.deepEqual(check(['dir/auxiliary','dir/com10.txt','dir/.env','dir/.env','📦']),[]);
});
test('index excludes untracked files',()=>{
  const cwd = mkdtempSync(join(tmpdir(),'caseharbor-'));
  try {
    const git = (...args)=>execFileSync('git',args,{cwd});
    git('init','-q');
    for (const p of ['мой файл','other']) writeFileSync(join(cwd,p),'');
    git('add','мой файл');
    assert.deepEqual(scan(cwd),{files:1,findings:[]});
  } finally { rmSync(cwd,{recursive:true,force:true}); }
});
test('all mode catches an unstaged game asset and honors gitignore',()=>{
  const cwd = mkdtempSync(join(tmpdir(),'caseharbor-'));
  try {
    const git = (...args)=>execFileSync('git',args,{cwd});
    git('init','-q');
    mkdirSync(join(cwd,'Assets','Textures'),{recursive:true});
    writeFileSync(join(cwd,'Assets','Textures','Icon.png'),'tracked');
    writeFileSync(join(cwd,'Assets','Textures','icon.png'),'untracked');
    writeFileSync(join(cwd,'.gitignore'),'Library/\n');
    mkdirSync(join(cwd,'Library'),{recursive:true});
    writeFileSync(join(cwd,'Library','Icon.png'),'ignored');
    git('add','Assets/Textures/Icon.png','.gitignore');
    const report = scan(cwd,{all:true});
    assert.equal(report.files,3);
    assert.deepEqual(report.findings.map(f=>f.rule),['name-collision']);
    assert.deepEqual([report.findings[0].path,report.findings[0].other].sort(),['Assets/Textures/Icon.png','Assets/Textures/icon.png'].sort());
  } finally { rmSync(cwd,{recursive:true,force:true}); }
});
