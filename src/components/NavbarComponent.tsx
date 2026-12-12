import { useEffect, useState } from "react";
import { ModpackEntry, ModpackIndex } from "../types";
import { earlyAccessTime, formatReleaseDate, isEnded, nextDeadline, releasePhase, releaseTime } from "../types/modpack";
import { useNow } from "../hooks/useNow";
import { fetchModpackIndex } from "../repositories/ModpackRepository";
import { navbar, item, settings } from "../styles/navbarStyles";
import { useLocation, useNavigate } from "react-router-dom";
import AppSettingsModal from './AppSettingsModal';
function NavbarSkeleton({ expanded }: { expanded: boolean }) {
    return (
        <>
            {[1, 2, 3].map((i) => (
                <div
                    key={i}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '6px 12px',
                        width: '100%',
                        boxSizing: 'border-box' as const,
                    }}
                >
                    <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: 'var(--radius-lg)',
                        backgroundColor: 'var(--bg-hover)',
                        flexShrink: 0,
                        animation: 'pulse 1.4s ease-in-out infinite',
                        animationDelay: `${i * 0.15}s`,
                    }} />
                    <div style={{
                        height: '12px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-hover)',
                        width: expanded ? '120px' : 0,
                        overflow: 'hidden',
                        animation: 'pulse 1.4s ease-in-out infinite',
                        animationDelay: `${i * 0.15}s`,
                        transition: 'width 0.2s',
                    }} />
                </div>
            ))}
        </>
    );
}

export default function NavbarComponent() {
    const [modpacks, setModpacks] = useState<ModpackEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);
    const [expanded, setExpanded] = useState(false);
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [settingsHovered, setSettingsHovered] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const [settingsOpen, setSettingsOpen] = useState(false);
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            setLoadFailed(false);
            try {
                const modpacksData: ModpackIndex = await fetchModpackIndex();
                setModpacks(modpacksData.modpacks);
            } catch (e) {
                console.error('Error cargando modpacks:', e);
                setLoadFailed(true);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [reloadKey]);

    // Se vuelve a pintar al llegar una fecha de lanzamiento o cierre para cambiar el icono
    const now = useNow(nextDeadline(modpacks));

    return (
        <nav
            style={navbar.nav(expanded)}
            onMouseEnter={() => setExpanded(true)}
            onMouseLeave={() => setExpanded(false)}
        >
            <div style={navbar.list}>
                {loading ? (
                    <NavbarSkeleton expanded={expanded} />
                ) : loadFailed ? (
                    <button
                        onClick={() => setReloadKey(k => k + 1)}
                        title="No se pudieron cargar los modpacks. Pulsa para reintentar."
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '12px 22px',
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            fontSize: '13px',
                        }}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0 }}>
                            <polyline points="23 4 23 10 17 10" />
                            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                        </svg>
                        {expanded && 'Reintentar'}
                    </button>
                ) : modpacks.length === 0 ? (
                    // Sin modpacks: mostrar un guión centrado
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '12px',
                        color: 'var(--text-faint)',
                        fontSize: '18px',
                    }}>
                        —
                    </div>
                ) : (
                    modpacks.map((modpack: ModpackEntry) => {
                        const isActive = location.pathname === `/modpacks/${modpack.id}`;
                        const releaseAt = releaseTime(modpack);
                        const earlyAt = earlyAccessTime(modpack);
                        const ended = isEnded(modpack, now);
                        const phase = ended ? 'open' : releasePhase(modpack, now);
                        const upcoming = phase === 'locked';
                        const earlyAccess = phase === 'early';
                        let title = modpack.name;
                        if (ended) title = `${modpack.name} · servidor terminado`;
                        else if (upcoming) title = `${modpack.name} · acceso anticipado el ${formatReleaseDate(earlyAt!)}`;
                        else if (earlyAccess) title = `${modpack.name} · acceso anticipado, abre el ${formatReleaseDate(releaseAt!)}`;
                        return (
                            <a
                                key={modpack.id}
                                onClick={isActive
                                    ? () => navigate('')
                                    : () => navigate(`/modpacks/${modpack.id}`, { state: { name: modpack.name } })
                                }
                                title={title}
                                style={item.link(hoveredId === modpack.id, isActive)}
                                onMouseEnter={() => setHoveredId(modpack.id)}
                                onMouseLeave={() => setHoveredId(null)}
                            >
                                <span style={item.thumbWrap}>
                                    <img src={modpack.imageUrl} alt={modpack.name} style={{ ...item.thumb(isActive), ...(ended ? item.thumbEnded : {}), ...(upcoming ? item.thumbUpcoming : {}) }} />
                                    {(upcoming || ended) && (
                                        <span style={{ ...item.lockBadge, ...(upcoming ? item.upcomingBadge : {}) }} aria-hidden>
                                            {ended ? (
                                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 22V4h14l-3 4 3 4H4" /></svg>
                                            ) : (
                                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></svg>
                                            )}
                                        </span>
                                    )}
                                </span>
                                <span style={item.nameCol(expanded)}>
                                    <span style={item.name(expanded, isActive)}>{modpack.name}</span>
                                    {upcoming && expanded && (
                                        <span style={item.releaseHint}>Acceso anticipado el {formatReleaseDate(earlyAt!)}</span>
                                    )}
                                    {earlyAccess && expanded && (
                                        <span style={item.releaseHint}>Acceso anticipado · abre el {formatReleaseDate(releaseAt!)}</span>
                                    )}
                                    {ended && expanded && (
                                        <span style={item.releaseHint}>Servidor terminado</span>
                                    )}
                                </span>
                            </a>
                        );
                    })
                )}
            </div>

            <div
                style={settings.wrap(settingsHovered)}
                onMouseEnter={() => setSettingsHovered(true)}
                onMouseLeave={() => setSettingsHovered(false)}
                onClick={() => setSettingsOpen(true)}
            >
                <span style={settings.icon}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                </span>
                <span style={settings.label(expanded)}>Ajustes</span>
            </div>
            {settingsOpen && (
                <AppSettingsModal onClose={() => setSettingsOpen(false)} />
            )}
        </nav>
    );
}