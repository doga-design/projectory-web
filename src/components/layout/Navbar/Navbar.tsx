import {
  useState,
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiArrowRight, FiChevronDown, FiMenu, FiX } from 'react-icons/fi';
import styles from './Navbar.module.css';
import { CaseStudiesMenu, ProductsMenu } from './NavMenus';
import { MOBILE_SUBMENUS } from './navMenuLinks';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useScrollLock } from '@/hooks/useScrollLock';
import logo from '@/assets/images/logo.svg';
import HeartIconNavSVG from '@/assets/images/heartIconNav.svg';
import SlideInMenu from '../SlideInMenu/SlideInMenu';
import CtaButton from '@/components/CtaButton/CtaButton';
import { useLikedProducts } from '@/context/LikedProductsContext';

type MenuId = 'products' | 'caseStudies';

/** `menu` gives the item a desktop dropdown, and an expandable section in the mobile menu
    (where the row only expands; its page is the section's last link, as on notion.com). */
const NAV_LINKS: readonly { to: string; label: string; menu?: MenuId }[] = [
  { to: '/who-we-are', label: 'Who We Are' },
  { to: '/products', label: 'Products', menu: 'products' },
  { to: '/case-studies', label: 'Case Studies', menu: 'caseStudies' },
  { to: '/partners', label: 'Partners' },
  { to: '/pricing', label: 'Pricing' },
];

const MENUS = { products: ProductsMenu, caseStudies: CaseStudiesMenu };

// Hover intent: a short wait before opening, so sweeping the pointer across the bar
// doesn't flash menus, and before closing, so the pointer can travel to the panel.
const MENU_OPEN_DELAY_MS = 90;
const MENU_CLOSE_DELAY_MS = 180;

/**
 * Desktop dropdown state. Opens on mouse hover (with intent delays), on click for
 * touch and keyboard, and closes on Escape, focus leaving, or navigation.
 */
function useNavMenus() {
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  // Menus render their contents (and load their images) only once first opened.
  const [visited, setVisited] = useState<Partial<Record<MenuId, true>>>({});
  const timer = useRef<number | undefined>(undefined);
  const lastPointer = useRef('');
  const triggers = useRef<Partial<Record<MenuId, HTMLButtonElement | null>>>({});
  const { pathname, search } = useLocation();

  const clearTimer = () => window.clearTimeout(timer.current);

  const open = (id: MenuId) => {
    clearTimer();
    setOpenMenu(id);
    setVisited((v) => (v[id] ? v : { ...v, [id]: true }));
  };

  const close = () => {
    clearTimer();
    setOpenMenu(null);
  };

  // Any navigation closes the open menu; unmounting drops a pending hover timer.
  useEffect(() => {
    window.clearTimeout(timer.current);
    setOpenMenu(null);
  }, [pathname, search]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEscapeKey(() => {
    const id = openMenu;
    close();
    if (id) triggers.current[id]?.focus();
  }, openMenu !== null);

  const itemProps = (id: MenuId) => ({
    onPointerEnter: (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      clearTimer();
      // Moving between triggers while a menu is open switches straight away.
      if (openMenu) open(id);
      else timer.current = window.setTimeout(() => open(id), MENU_OPEN_DELAY_MS);
    },
    onPointerLeave: (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      clearTimer();
      timer.current = window.setTimeout(() => setOpenMenu(null), MENU_CLOSE_DELAY_MS);
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close();
    },
  });

  // Props for the chevron button (the label next to it is a plain page link).
  const triggerProps = (id: MenuId) => ({
    ref: (el: HTMLButtonElement | null) => {
      triggers.current[id] = el;
    },
    onPointerDown: (e: PointerEvent) => {
      lastPointer.current = e.pointerType;
    },
    onClick: () => {
      // A mouse click on an already hovered-open menu keeps it open; touch and
      // keyboard (no pointer) toggle.
      if (lastPointer.current === 'mouse') open(id);
      else if (openMenu === id) close();
      else open(id);
      lastPointer.current = '';
    },
  });

  return { openMenu, visited, close, itemProps, triggerProps };
}

type NavIslandProps = {
  variant: 'like' | 'menu';
  menuOpen: boolean;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'children'>;

/** Shared mobile island chrome — like + hamburger use the same transitions. */
function NavIsland({ variant, menuOpen, className, children, ...rest }: NavIslandProps) {
  const variantClass = variant === 'like' ? styles.likeIsland : styles.menuIsland;
  return (
    <button
      type="button"
      className={`${styles.navIsland} ${variantClass}${className ? ` ${className}` : ''}`}
      tabIndex={menuOpen ? -1 : undefined}
      aria-hidden={menuOpen}
      {...rest}
    >
      {children}
    </button>
  );
}

const LIKE_ENTER_MS = 450;
const LIKE_EXIT_MS = 200;
const HEART_PULSE_MS = 360;

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  // Which section of the mobile menu is expanded; one at a time, reset when it closes.
  const [mobileSection, setMobileSection] = useState<MenuId | null>(null);
  const [isSlideInOpen, setIsSlideInOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [likeMounted, setLikeMounted] = useState(false);
  const [likeMotion, setLikeMotion] = useState<'enter' | 'exit' | null>(null);
  const [heartPulse, setHeartPulse] = useState(false);
  const { likedProducts } = useLikedProducts();
  const prevLikedCount = useRef(0);
  const menus = useNavMenus();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY >= window.innerHeight);
    };
    window.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const count = likedProducts.length;
    const prev = prevLikedCount.current;

    if (count > 0 && prev === 0) {
      setLikeMounted(true);
      setLikeMotion('enter');
    } else if (count === 0 && prev > 0) {
      setLikeMotion('exit');
    } else if (count > prev && prev > 0) {
      setHeartPulse(true);
    }

    prevLikedCount.current = count;
  }, [likedProducts.length]);

  useEffect(() => {
    if (likeMotion !== 'enter') return;
    const t = window.setTimeout(() => setLikeMotion(null), LIKE_ENTER_MS);
    return () => window.clearTimeout(t);
  }, [likeMotion]);

  useEffect(() => {
    if (likeMotion !== 'exit') return;
    const t = window.setTimeout(() => {
      setLikeMounted(false);
      setLikeMotion(null);
    }, LIKE_EXIT_MS);
    return () => window.clearTimeout(t);
  }, [likeMotion]);

  useEffect(() => {
    if (!heartPulse) return;
    const t = window.setTimeout(() => setHeartPulse(false), HEART_PULSE_MS);
    return () => window.clearTimeout(t);
  }, [heartPulse]);

  // The navbar is the only overlay that compensates for the scrollbar width.
  useScrollLock(menuOpen, { compensateScrollbar: true });

  const closeMenu = () => {
    setMenuOpen(false);
    setMobileSection(null);
  };
  const toggleMenu = () => (menuOpen ? closeMenu() : setMenuOpen(true));

  useEscapeKey(closeMenu, menuOpen);

  const likeMotionClass =
    likeMotion === 'enter'
      ? styles.likeButtonReveal
      : likeMotion === 'exit'
        ? styles.likeButtonExit
        : undefined;
  const heartIconClass = `${styles.heartIcon}${heartPulse ? ` ${styles.heartPulse}` : ''}`;

  return (
    <>
      <nav className={`${styles.navbar} ${scrolled ? styles.scrolled : ''}`}>
        <div
          className={`${styles.menuOverlay} ${menuOpen ? styles.open : ''}`}
          onClick={closeMenu}
          aria-hidden={!menuOpen}
        />

        <div className={`${styles.navCluster} ${menuOpen ? styles.expanded : ''}`}>
          <div className={styles.navShell}>
            <div className={styles.navRow}>
              <Link to="/" className={styles.logo}>
                <img src={logo} alt="Projectory Logo" className={styles.logoImage} />
              </Link>

              <div className={styles.navEnd}>
                <div className={styles.navRight}>
                  <ul className={styles.desktopNav}>
                    {NAV_LINKS.map(({ to, label, menu }) => {
                      if (!menu) {
                        return (
                          <li key={to}>
                            <Link to={to} className={styles.navLink}>
                              {label}
                            </Link>
                          </li>
                        );
                      }
                      const Menu = MENUS[menu];
                      const isOpen = menus.openMenu === menu;
                      const panelId = `nav-menu-${menu}`;
                      return (
                        <li key={to} {...menus.itemProps(menu)}>
                          {/* One hover chip, two targets: the label goes to the page,
                              the chevron opens the menu (for keyboard and touch). */}
                          <div
                            className={`${styles.navLink} ${styles.menuTrigger}${isOpen ? ` ${styles.menuTriggerOpen}` : ''}`}
                          >
                            <Link to={to} className={styles.menuTriggerLink}>
                              {label}
                            </Link>
                            <button
                              type="button"
                              className={styles.menuToggle}
                              aria-label={`${label} menu`}
                              aria-expanded={isOpen}
                              aria-controls={panelId}
                              {...menus.triggerProps(menu)}
                            >
                              <FiChevronDown className={styles.menuChevron} aria-hidden="true" />
                            </button>
                          </div>
                          <div
                            id={panelId}
                            className={`${styles.menuPanel}${isOpen ? ` ${styles.menuPanelOpen}` : ''}`}
                          >
                            <div className={styles.menuContent}>
                              {menus.visited[menu] && <Menu onNavigate={menus.close} />}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className={styles.navActions}>
                    <CtaButton to="/get-started">Get Started</CtaButton>
                    {likeMounted && (
                      <button
                        className={`${styles.slideInToggleBtn}${likeMotionClass ? ` ${likeMotionClass}` : ''}`}
                        onClick={() => setIsSlideInOpen(true)}
                        aria-label="Liked products"
                        tabIndex={likeMotion === 'exit' ? -1 : undefined}
                      >
                        <img className={heartIconClass} src={HeartIconNavSVG} alt="" />
                      </button>
                    )}
                  </div>
                </div>

                <div className={styles.navMobileTrailing}>
                  <button
                    type="button"
                    className={styles.closeToggle}
                    onClick={toggleMenu}
                    aria-label="Close menu"
                    aria-expanded={menuOpen}
                    aria-hidden={!menuOpen}
                    tabIndex={menuOpen ? undefined : -1}
                  >
                    <FiX className={styles.menuIcon} />
                  </button>
                </div>
              </div>
            </div>

            <div className={`${styles.mobileMenu} ${menuOpen ? styles.open : ''}`}>
              <ul>
                {NAV_LINKS.map(({ to, label, menu }) => {
                  if (!menu) {
                    return (
                      <li key={to}>
                        <Link to={to} onClick={closeMenu}>
                          {label}
                        </Link>
                      </li>
                    );
                  }
                  const isOpen = mobileSection === menu;
                  const sectionId = `mobile-menu-${menu}`;
                  return (
                    <li key={to} className={styles.mobileItem}>
                      {/* The whole row is one tap target that expands the section; a split
                          label/chevron is too easy to mis-tap on a phone. */}
                      <button
                        type="button"
                        className={styles.mobileToggle}
                        aria-expanded={isOpen}
                        aria-controls={sectionId}
                        onClick={() => setMobileSection(isOpen ? null : menu)}
                      >
                        {label}
                        <FiChevronDown className={styles.menuChevron} aria-hidden="true" />
                      </button>
                      <div
                        id={sectionId}
                        className={`${styles.mobileSub}${isOpen ? ` ${styles.mobileSubOpen}` : ''}`}
                      >
                        <div className={styles.mobileSubInner}>
                          <ul className={styles.mobileSubList}>
                            {MOBILE_SUBMENUS[menu].map((link) => (
                              <li key={link.to}>
                                <Link to={link.to} onClick={closeMenu}>
                                  {link.label}
                                </Link>
                              </li>
                            ))}
                            <li>
                              <Link to={to} className={styles.mobileAllLink} onClick={closeMenu}>
                                All {label.toLowerCase()}
                                <FiArrowRight aria-hidden="true" />
                              </Link>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <CtaButton to="/get-started" className={styles.mobileCtaButton} onClick={closeMenu}>
                Get Started
              </CtaButton>
            </div>
          </div>

          <div className={styles.navIslands}>
            {likeMounted && (
              <NavIsland
                variant="like"
                menuOpen={menuOpen}
                className={likeMotionClass}
                onClick={() => setIsSlideInOpen(true)}
                aria-label="Liked products"
                tabIndex={menuOpen || likeMotion === 'exit' ? -1 : undefined}
              >
                <img className={heartIconClass} src={HeartIconNavSVG} alt="" />
              </NavIsland>
            )}

            <NavIsland
              variant="menu"
              menuOpen={menuOpen}
              onClick={toggleMenu}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <FiMenu className={styles.menuIcon} />
            </NavIsland>
          </div>
        </div>
      </nav>

      <SlideInMenu isOpen={isSlideInOpen} onClose={() => setIsSlideInOpen(false)} />
    </>
  );
};

export default Navbar;
