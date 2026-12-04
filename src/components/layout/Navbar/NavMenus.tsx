import { Link } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';
import CloudinaryImage from '@/components/CloudinaryImage/CloudinaryImage';
import { caseStudiesData, caseStudyEventTypes } from '@/data/caseStudies';
import { ctaPair, featuredStudy, productTags } from '@/pages/Products/productsData';
import styles from './NavMenus.module.css';

type MenuProps = {
  /** Called when a link in the menu is followed, so the navbar can close it. */
  onNavigate: () => void;
};

const objectives = productTags.filter((tag) => tag.value !== 'All Products');

/** Products dropdown: the catalogue's objective filters, plus the custom-product and Product Finder cards. */
export function ProductsMenu({ onNavigate }: MenuProps) {
  return (
    <div className={styles.menuLayout}>
      <div>
        <p className={styles.eyebrow}>Browse by Objective</p>
        <ul className={styles.objectiveList}>
          {objectives.map((tag) => (
            <li key={tag.value}>
              <Link
                to={`/products?tag=${encodeURIComponent(tag.value)}#tagContent`}
                className={styles.menuLink}
                onClick={onNavigate}
              >
                {tag.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link to="/products" className={styles.allLink} onClick={onNavigate}>
          All products
          <FiArrowRight aria-hidden="true" />
        </Link>
      </div>

      <div className={styles.promos}>
        {ctaPair.map((card) => (
          <Link
            key={card.button.label}
            to={card.button.to}
            className={styles.promo}
            data-accent={card.accent}
            onClick={onNavigate}
          >
            <span className={styles.promoTitle}>{card.title.replace(/\n/g, ' ')}</span>
            <span className={styles.promoBody}>{card.body}</span>
            <span className={styles.promoCta}>
              {card.button.label}
              <FiArrowRight aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** Shown beside the event types: the first case studies featured on the Products page, with
    the same images. */
const NAV_FEATURED_COUNT = 2;
const featuredStudies = featuredStudy.studies.slice(0, NAV_FEATURED_COUNT).flatMap(({ id, image }) => {
  const study = caseStudiesData.find((s) => s.id === id);
  return study ? [{ id, image, name: study.name.trim(), tagline: study.tagline.trim() }] : [];
});

/** Case Studies dropdown: the studies by event type (as in the footer), plus featured studies. */
export function CaseStudiesMenu({ onNavigate }: MenuProps) {
  return (
    <div className={styles.menuLayout}>
      <div>
        <p className={styles.eyebrow}>Event Type</p>
        <ul className={styles.linkList}>
          {caseStudyEventTypes.map(({ label, id }) => (
            <li key={id}>
              <Link to={`/case-study/${id}`} className={styles.menuLink} onClick={onNavigate}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <Link to="/case-studies" className={styles.allLink} onClick={onNavigate}>
          All case studies
          <FiArrowRight aria-hidden="true" />
        </Link>
      </div>

      <div>
        <p className={`${styles.eyebrow} ${styles.cardsEyebrow}`}>Featured</p>
        <ul className={styles.studyGrid}>
          {featuredStudies.map((study) => (
            <li key={study.id}>
              <Link to={`/case-study/${study.id}`} className={styles.studyCard} onClick={onNavigate}>
                <span className={styles.studyImageWrap}>
                  <CloudinaryImage
                    src={study.image}
                    widths={[320, 640]}
                    sizes="280px"
                    alt=""
                    loading="lazy"
                    className={styles.studyImage}
                  />
                </span>
                <span className={styles.studyName}>{study.name}</span>
                <span className={styles.studyTagline}>{study.tagline}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
