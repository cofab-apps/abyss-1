"""Check the public release guide against the package selected by the simulator."""
import json
import re
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

root = Path(__file__).resolve().parents[1]
catalog = json.loads((root / "simulator/firmwares.json").read_text())
current = next(item for item in catalog["firmwares"] if item["id"] == catalog["default"])
version = current["version"]
firmware = (root / "simulator" / current["package"]).resolve()
if not firmware.is_file() or not firmware.name.endswith(f"-{version}.fwsc"):
    raise SystemExit(f"Simulator package and version disagree: {firmware.name}, {version}")

version_text = re.compile(rf"(?<![\d.]){re.escape(version)}(?![\d.])")
manual_title = f"{current['name']} {version} User Manual"
link_pattern = re.compile(r"(!?\[([^\]\n]*)\])\(([^)\s]+)\)")
errors = []


def github_heading(heading):
    return re.sub(r"[^\w -]", "", heading.lower()).replace(" ", "-")


def package_url(url):
    # Accept main or a pinned revision of the same project and package.
    target = urlsplit(url)
    repo = urlsplit(current["repo"]).path.strip("/")
    prefix = f"/{repo}/"
    revision, _, file = unquote(target.path).removeprefix(prefix).partition("/")
    return (target.scheme == "https" and target.netloc == "raw.githubusercontent.com"
            and target.path.startswith(prefix) and revision and file == firmware.relative_to(root).as_posix())


pages = ["README.md", "docs/MANUAL.md", "docs/FEATURES.md", "docs/FIELD-GUIDE.md", "docs/MONSTER-KEYS.md"]
content = {name: (root / name).read_text() for name in pages}
for name, body in content.items():
    headings = re.findall(r"^## (.+)$", body, re.M)
    if name == "docs/MONSTER-KEYS.md":
        if not headings or not version_text.search(headings[0]):
            errors.append(f"{name}: the first release must be {version}")
    elif not version_text.search(body.splitlines()[0]):
        errors.append(f"{name}: heading must identify release {version}")
    for marker, label, link in link_pattern.findall(body):
        target = urlsplit(link)
        if target.scheme or target.netloc:
            continue
        page = root / name
        path = page.parent / unquote(target.path) if target.path else page
        if not path.exists():
            errors.append(f"{name}: missing {link}")
        elif target.fragment and path.suffix == ".md":
            titles = re.findall(r"^#{1,6} (.+)$", path.read_text(), re.M)
            if unquote(target.fragment) not in {github_heading(t) for t in titles}:
                errors.append(f"{name}: missing heading {link}")
        if marker.startswith("!") and not label.strip():
            errors.append(f"{name}: image needs a description: {link}")

if content["docs/MANUAL.md"].splitlines()[0] != f"# {manual_title}":
    errors.append(f"docs/MANUAL.md: expected title '{manual_title}'")

readme = content["README.md"]
sections = [f"New in {version}", "Quick start", "What you can play", "Verification and playtesting",
            "Earlier releases", "Credits"]
headings = re.findall(r"^## (.+)$", readme, re.M)
if [h for h in headings if h in sections] != sections:
    errors.append("README.md: keep the release sections in the order described in CONTRIBUTING.md")

intro = link_pattern.findall(readme.partition("\n## ")[0])
links = {link: label for _, label, link in intro}
notes = re.search(r"^## (.+)$", content["docs/MONSTER-KEYS.md"], re.M)
required = ["docs/MANUAL.md", "docs/MANUAL.md#button-map-and-combinations", "docs/FEATURES.md"]
if notes:
    required.append("docs/MONSTER-KEYS.md#" + github_heading(notes[1]))
for link in required:
    if link not in links:
        errors.append(f"README.md: missing release navigation link {link}")
if f"{version} User Manual" not in links.get("docs/MANUAL.md", ""):
    errors.append("README.md: identify the current User Manual by version in the link label")

player_packages = [url for link in links if urlsplit(link).netloc == "joakimeriksson.github.io"
                   for url in parse_qs(urlsplit(link).query).get("package", [])]
if not any(package_url(url) for url in player_packages):
    errors.append("README.md: the browser player must open the selected firmware")
if not any(package_url(link) for link in links):
    errors.append("README.md: link directly to the selected FM-1 download")

for name in ("README.md", "docs/MANUAL.md"):
    if not any(marker.startswith("!") and f"/{version}/" in link
               for marker, _, link in link_pattern.findall(content[name])):
        errors.append(f"{name}: illustrate the release with a native {version} capture")

if errors:
    raise SystemExit("\n".join(errors))
print(f"Verified {version} release navigation, firmware links, User Manual, illustrations and local guide links.")
