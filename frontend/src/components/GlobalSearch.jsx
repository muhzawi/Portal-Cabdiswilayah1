import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "../material-icons";
import { useApp } from "../context/AppContext";
import api from "../api";

const SEARCH_GROUPS = [
  { type: "apps", label: "Aplikasi" },
  { type: "schools", label: "Sekolah" },
  { type: "users", label: "Pengguna" },
  { type: "tasks", label: "Tugas dan notifikasi" },
];

function getResultPath(result) {
  const searchTerm = encodeURIComponent(result.searchTerm || result.title);
  if (result.type === "apps") return `/apps?q=${searchTerm}`;
  if (result.type === "schools") {
    return `/dashboard?tab=schools&search=${encodeURIComponent(result.searchTerm || result.id)}`;
  }
  if (result.type === "users") {
    return `/dashboard?tab=monitoring&search=${searchTerm}`;
  }
  return `/tasks/${encodeURIComponent(result.id)}`;
}

export default function GlobalSearch() {
  const { user } = useApp();
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const requestControllerRef = useRef(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const isSuperUser = ["super_user", "superadmin"].includes(user?.role);
  const placeholder = isSuperUser
    ? "Cari aplikasi, sekolah, pengguna, tugas..."
    : user?.type === "school"
      ? "Cari aplikasi atau tugas..."
      : "Cari aplikasi...";

  const groupedResults = useMemo(
    () => SEARCH_GROUPS
      .map((group) => ({
        ...group,
        results: results.filter((result) => result.type === group.type),
      }))
      .filter((group) => group.results.length > 0),
    [results],
  );
  const flatResults = useMemo(
    () => groupedResults.flatMap((group) => group.results),
    [groupedResults],
  );

  useEffect(() => {
    if (!isOpen || debouncedQuery.length < 2) return undefined;

    const controller = new AbortController();
    requestControllerRef.current = controller;
    api.get("/api/search", {
      params: { q: debouncedQuery },
      signal: controller.signal,
    })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResults(data.results || []);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setSearchError(error.response?.data?.error || "Pencarian gagal. Coba lagi.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsSearching(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, isOpen]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  useEffect(() => () => {
    clearTimeout(debounceTimerRef.current);
    requestControllerRef.current?.abort();
  }, []);

  const handleChange = (event) => {
    const nextQuery = event.target.value;
    const normalizedQuery = nextQuery.trim();
    setQuery(nextQuery);
    setIsOpen(true);
    setResults([]);
    setSearchError("");
    setActiveIndex(-1);
    clearTimeout(debounceTimerRef.current);
    requestControllerRef.current?.abort();

    if (normalizedQuery.length < 2) {
      setDebouncedQuery("");
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    debounceTimerRef.current = setTimeout(
      () => setDebouncedQuery(normalizedQuery),
      250,
    );
  };

  const selectResult = (result) => {
    navigate(getResultPath(result));
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    } else if (event.key === "ArrowDown" && flatResults.length > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % flatResults.length);
    } else if (event.key === "ArrowUp" && flatResults.length > 0) {
      event.preventDefault();
      setActiveIndex((current) => (
        current <= 0 ? flatResults.length - 1 : current - 1
      ));
    } else if (event.key === "Enter" && flatResults.length > 0) {
      event.preventDefault();
      selectResult(flatResults[activeIndex >= 0 ? activeIndex : 0]);
    }
  };

  let resultIndex = 0;
  return (
    <div className="header-search global-search" ref={containerRef}>
      <Search size={18} aria-hidden="true" />
      <input
        type="search"
        value={query}
        placeholder={placeholder}
        aria-label="Cari data"
        aria-autocomplete="list"
        aria-expanded={isOpen && query.trim().length >= 2}
        aria-controls="global-search-results"
        aria-activedescendant={activeIndex >= 0 ? `global-search-option-${activeIndex}` : undefined}
        onChange={handleChange}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
      />
      {isOpen && query.trim().length >= 2 && (
        <div
          className="global-search-results"
          id="global-search-results"
          role="listbox"
          aria-label="Hasil pencarian"
          aria-busy={isSearching}
        >
          {isSearching ? (
            <div className="global-search-message">Mencari...</div>
          ) : searchError ? (
            <div className="global-search-message is-error" role="alert">
              {searchError}
            </div>
          ) : groupedResults.length === 0 ? (
            <div className="global-search-message">Tidak ada hasil yang cocok.</div>
          ) : (
            groupedResults.map((group) => (
              <section className="global-search-group" key={group.type}>
                <h2>{group.label}</h2>
                {group.results.map((result) => {
                  const currentIndex = resultIndex;
                  resultIndex += 1;
                  return (
                    <button
                      type="button"
                      className={`global-search-result ${activeIndex === currentIndex ? "is-active" : ""}`}
                      id={`global-search-option-${currentIndex}`}
                      role="option"
                      aria-selected={activeIndex === currentIndex}
                      key={`${result.type}-${result.id}`}
                      onMouseEnter={() => setActiveIndex(currentIndex)}
                      onClick={() => selectResult(result)}
                    >
                      <span className="global-search-result-copy">
                        <strong>{result.title}</strong>
                        <span>{result.subtitle}</span>
                      </span>
                    </button>
                  );
                })}
              </section>
            ))
          )}
        </div>
      )}
    </div>
  );
}
