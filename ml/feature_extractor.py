"""
feature_extractor.py
Extracts URL-based features for phishing detection.
All features are numeric (int or float) for ML compatibility.
"""

import re
import math
import ipaddress
from urllib.parse import urlparse
import tldextract


# ─── Suspicious keyword lists ────────────────────────────────────────────────
PHISHING_KEYWORDS = [
    "login", "signin", "sign-in", "logon", "verify", "verification",
    "secure", "security", "update", "confirm", "account", "banking",
    "paypal", "ebay", "amazon", "apple", "microsoft", "google",
    "password", "passwd", "credential", "authenticate", "wallet",
    "submit", "webscr", "cmdwebscr",
]

SUSPICIOUS_TLDS = [
    ".tk", ".ml", ".ga", ".cf", ".gq",       # Freenom free TLDs
    ".xyz", ".top", ".club", ".online", ".site",
    ".click", ".link", ".loan", ".pw",
]


# ─── Helper functions ─────────────────────────────────────────────────────────
def _is_ip_address(hostname: str) -> int:
    """Returns 1 if hostname is an IP address, else 0."""
    try:
        ipaddress.ip_address(hostname)
        return 1
    except ValueError:
        return 0


def _shannon_entropy(s: str) -> float:
    """Calculates Shannon entropy of a string."""
    if not s:
        return 0.0
    freq = {}
    for ch in s:
        freq[ch] = freq.get(ch, 0) + 1
    n = len(s)
    return -sum((c / n) * math.log2(c / n) for c in freq.values())


def _count_subdomains(extracted) -> int:
    """Count the number of subdomains."""
    subdomain = extracted.subdomain
    if not subdomain:
        return 0
    return len(subdomain.split("."))


# ─── Main feature extraction function ────────────────────────────────────────
def extract_features(url: str) -> dict:
    """
    Extract a feature dictionary from a URL string.

    Parameters
    ----------
    url : str
        The full URL to analyze.

    Returns
    -------
    dict
        A flat dictionary of numeric features.
    """
    # Ensure URL has a scheme for urlparse to work correctly
    if not url.startswith(("http://", "https://")):
        url = "http://" + url

    parsed = urlparse(url)
    extracted = tldextract.extract(url)

    full_url     = url
    scheme       = parsed.scheme          # http / https
    hostname     = parsed.netloc          # e.g. www.google.com
    path         = parsed.path            # /path/to/page
    query        = parsed.query           # a=1&b=2
    domain       = extracted.domain       # google
    suffix       = extracted.suffix       # com
    subdomain    = extracted.subdomain    # www

    url_lower = full_url.lower()

    features = {
        # ── Length-based ──────────────────────────────────────────────────
        "url_length":            len(full_url),
        "hostname_length":       len(hostname),
        "path_length":           len(path),
        "query_length":          len(query),

        # ── Character counts ──────────────────────────────────────────────
        "num_dots":              full_url.count("."),
        "num_hyphens":           full_url.count("-"),
        "num_underscores":       full_url.count("_"),
        "num_slashes":           full_url.count("/"),
        "num_question_marks":    full_url.count("?"),
        "num_equal_signs":       full_url.count("="),
        "num_at_signs":          full_url.count("@"),
        "num_ampersands":        full_url.count("&"),
        "num_exclamation":       full_url.count("!"),
        "num_percent":           full_url.count("%"),
        "num_hash":              full_url.count("#"),
        "num_digits":            sum(c.isdigit() for c in full_url),

        # ── Structural flags ──────────────────────────────────────────────
        "uses_https":            1 if scheme == "https" else 0,
        "has_ip_address":        _is_ip_address(hostname.split(":")[0]),
        "has_at_in_url":         1 if "@" in full_url else 0,
        "has_double_slash_redirect": 1 if "//" in path else 0,
        "has_prefix_suffix":     1 if "-" in domain else 0,
        "num_subdomains":        _count_subdomains(extracted),

        # ── Domain-based ──────────────────────────────────────────────────
        "domain_length":         len(domain),
        "domain_entropy":        round(_shannon_entropy(domain), 4),
        "has_suspicious_tld":    1 if any(
                                     full_url.lower().endswith(t)
                                     or f"{t}/" in full_url.lower()
                                     for t in SUSPICIOUS_TLDS
                                 ) else 0,

        # ── Keyword-based ─────────────────────────────────────────────────
        "has_phishing_keyword":  1 if any(kw in url_lower for kw in PHISHING_KEYWORDS) else 0,
        "phishing_keyword_count": sum(1 for kw in PHISHING_KEYWORDS if kw in url_lower),

        # ── Miscellaneous ─────────────────────────────────────────────────
        "url_entropy":           round(_shannon_entropy(full_url), 4),
        "has_port":              1 if parsed.port is not None else 0,
        "is_shortened_url":      1 if domain in (
                                     "bit", "tinyurl", "t", "goo", "ow",
                                     "is", "tiny", "cli", "buff", "adf"
                                 ) else 0,
    }

    return features


def features_to_list(url: str) -> list:
    """Return features as an ordered list (for model prediction)."""
    return list(extract_features(url).values())


FEATURE_NAMES = list(extract_features("http://example.com").keys())


if __name__ == "__main__":
    test_urls = [
        "https://www.google.com/search?q=python",
        "http://192.168.1.1/login/verify?user=admin",
        "http://paypal-secure-login.tk/webscr?cmd=_login-submit",
        "https://amazon-account-update.ml/signin/verify/password",
    ]
    for u in test_urls:
        f = extract_features(u)
        print(f"\nURL: {u}")
        for k, v in f.items():
            print(f"  {k}: {v}")
