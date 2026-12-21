#!/usr/bin/env python3
"""
WzyPlay-Data Catalog Generator (Orion-Data Compatible)
Generates an independent `apps.json` fully compatible with Orion's CatalogProcessor.kt
by aggregating verified open-source Android apps from IzzyOnDroid Index v2 (and optionally F-Droid v2).
"""

from __future__ import annotations

import json
import os
import re
import urllib.request
from pathlib import Path
from typing import Any

IZZY_BASE = "https://apt.izzysoft.de/fdroid/repo"
FDROID_BASE = "https://f-droid.org/repo"
LOCALES = ("pt-BR", "pt", "en-US", "en")
OUT_DIR = Path(__file__).resolve().parent / "dist"


def fetch_json(url: str) -> dict[str, Any]:
    req = urllib.request.Request(url, headers={"User-Agent": "WzyPlay-Data/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def pick_text(obj: Any) -> str:
    if isinstance(obj, str):
        return obj
    if not isinstance(obj, dict):
        return ""
    for loc in LOCALES:
        v = obj.get(loc)
        if isinstance(v, str) and v.strip():
            return v
    return next((str(v) for v in obj.values() if isinstance(v, str) and v.strip()), "")


def pick_asset(obj: Any) -> str | None:
    if not isinstance(obj, dict):
        return None
    for loc in LOCALES:
        entry = obj.get(loc)
        if isinstance(entry, dict) and entry.get("name"):
            return str(entry["name"])
    return None


def clean_html(text: str) -> str:
    text = re.sub(r"(?i)<br\s*/?>", "\n", text)
    text = re.sub(r"<[^>]+>", "", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def extract_github_repo(source_url: str | None) -> str:
    if not source_url:
        return ""
    m = re.search(r"https?://github\.com/([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)", source_url)
    return m.group(1).removesuffix(".git") if m else ""


def extract_gitlab_repo(source_url: str | None) -> tuple[str, str]:
    if not source_url:
        return "", ""
    m = re.search(r"https?://(gitlab\.com)/([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)", source_url)
    return (m.group(1), m.group(2).removesuffix(".git")) if m else ("", "")


def extract_codeberg_repo(source_url: str | None) -> str:
    if not source_url:
        return ""
    m = re.search(r"https?://codeberg\.org/([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)", source_url)
    return m.group(1).removesuffix(".git") if m else ""


def format_size(size_bytes: int) -> str:
    if size_bytes <= 0:
        return "Varies"
    mb = size_bytes / (1024 * 1024)
    return f"{mb:.1f} MB" if mb >= 1 else f"{max(1, size_bytes // 1024)} KB"


def convert_index(index: dict[str, Any], base_url: str) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for pkg, data in index.get("packages", {}).items():
        meta = data.get("metadata", {})
        versions = data.get("versions", {})
        name = pick_text(meta.get("name"))
        if not name:
            continue

        latest = max(
            versions.values(),
            key=lambda v: int((v.get("manifest") or {}).get("versionCode") or 0),
            default=None,
        )
        if not latest or not (latest.get("file") or {}).get("name"):
            continue

        f = latest["file"]
        manifest = latest.get("manifest") or {}
        source_url = meta.get("sourceCode") or ""
        gh = extract_github_repo(source_url)
        gl_domain, gl_repo = extract_gitlab_repo(source_url)
        cb = extract_codeberg_repo(source_url)
        icon_path = pick_asset(meta.get("icon"))
        shots_obj = (meta.get("screenshots") or {}).get("phone") or {}
        shots: list[str] = []
        for loc in LOCALES:
            arr = shots_obj.get(loc)
            if isinstance(arr, list) and arr:
                shots = [f"{base_url}{s['name']}" for s in arr if isinstance(s, dict) and s.get("name")][:8]
                break

        ver_name = str(manifest.get("versionName") or "Latest")
        raw_cats = meta.get("categories") or ["Utilities"]
        result.append({
            "id": pkg,
            "name": name,
            "description": clean_html(pick_text(meta.get("summary")) or pick_text(meta.get("description"))),
            "icon": f"{base_url}{icon_path}" if icon_path else "",
            "version": ver_name,
            "latestVersion": ver_name,
            "downloadUrl": f"{base_url}/{str(f['name']).lstrip('/')}",
            "repoUrl": source_url,
            "githubRepo": gh,
            "gitlabRepo": gl_repo,
            "gitlabDomain": gl_domain,
            "codebergRepo": cb,
            "packageName": pkg,
            "category": str(raw_cats[0]),
            "platform": "Android",
            "size": format_size(int(f.get("size") or 0)),
            "author": str(meta.get("authorName") or pkg.split(".")[0]),
            "tags": [str(c) for c in raw_cats[:4]],
            "screenshots": shots,
        })
    return result


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    include_fdroid = os.environ.get("INCLUDE_FDROID", "false").lower() == "true"

    print("Fetching IzzyOnDroid Index v2...")
    apps = convert_index(fetch_json(f"{IZZY_BASE}/index-v2.json"), IZZY_BASE)
    by_pkg = {a["packageName"]: a for a in apps}

    if include_fdroid:
        print("Fetching F-Droid Index v2...")
        for a in convert_index(fetch_json(f"{FDROID_BASE}/index-v2.json"), FDROID_BASE):
            by_pkg.setdefault(a["packageName"], a)

    out_apps = list(by_pkg.values())
    (OUT_DIR / "apps.json").write_text(json.dumps(out_apps, ensure_ascii=False), encoding="utf-8")
    print(f"Generated {len(out_apps)} WzyPlay apps -> {OUT_DIR / 'apps.json'}")


if __name__ == "__main__":
    main()
