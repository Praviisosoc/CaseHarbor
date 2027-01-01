# CaseHarbor

Catch Git paths that can break a Windows checkout while the change is still on Linux.
One portable script. Requires Git and Node.js 22 or later. No package install or network access.

## Try it

    node caseharbor.mjs /path/to/repository
    node caseharbor.mjs --json .
    node --test

The default target is the current Git repository. The scan reads indexed names, including staged additions. It skips untracked files and never reads file contents or renames anything. Run after staging or on a Linux CI runner before starting cross-platform builds.

Example output for a repository containing two conflicting icons and a device name

    name-collision "assets/icon.png" vs "assets/Icon.png"
    reserved-device "docs/AUX.txt"
    3 tracked paths, 2 findings

Rename one icon on a case-sensitive filesystem and update references. Rename AUX.txt to auxiliary.txt. Stage the fixes and rerun the scan.

## Interpreting results

Exit codes are 0 for clean, 1 for findings and 2 for a scan error. JSON contains files (count) and findings (rule, path and optional other). Paths are relative to the repository root. Directory conflicts are reported even when their children differ.

The comparison uses NFC, lowercase and removal of trailing spaces and dots. This is a conservative approximation. Actual filesystem rules vary. The tool also flags common Windows device names, forbidden characters and components over 255 UTF-16 units. It does not check full checkout length, symlink targets or submodule contents. Non-UTF-8 paths and index listings over 128 MiB stop the scan.

## Maintenance

GitHub Actions runs tests and a self-scan on pushes, pull requests and Mondays on Linux, Windows and macOS when enabled. For a false positive, provide anonymized paths, OS and expected behavior. Add a regression case to caseharbor.test.mjs before changing a rule. Run node --test and review the JSON output before releasing.

## Быстрый старт

Скопируйте caseharbor.mjs в удобную папку. Выполните в ней команду

    node caseharbor.mjs "C:\Projects\My Game"

Проверяются пути из индекса Git. Добавьте новые файлы через git add перед проверкой. При конфликте переименуйте файл, обновите ссылки и повторите проверку. Утилита сама ничего не меняет.
