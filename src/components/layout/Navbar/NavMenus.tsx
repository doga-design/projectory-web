import { Link } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';
import CloudinaryImage from '@/components/CloudinaryImage/CloudinaryImage';
import { caseStudiesData } from '@/data/caseStudies';
import { ctaPair, featuredStudy, productTags } from '@/pages/Products/productsData';
import styles from './NavMenus.module.css';

type MenuProps = {
  /** Called when a link in the menu is followed, so the navbar can close it. */
  onNavigate: () => void;
};

// The four working brand accents, cycled over the objective swatches.
const ACCENTS = ['coral', 'teal', 'lime', 'pink'] as const;

const objectives = productTags.filter((tag) => tag.value !== 'All Products');

/** Products dropdown: the catalogue's objective filters, plus the custom-product and Product Finder cards. */
export function ProductsMenu({ onNavigate }: MenuProps) {
  return (
    <div className={styles.productsLayout}>
      <div>
        <p className={styles.eyebrow}>Browse by objective</p>
        <ul className={styles.objectiveList}>
          {objectives.map((tag, i) => (
            <li key={tag.value}>
              <Link
                to={`/products?tag=${encodeURIComponent(tag.value)}#tagContent`}
                className={styles.objectiveLink}
                data-accent={ACCENTS[i % ACCENTS.length]}
                onClick={onNavigate}
              >
                <span className={styles.swatch} aria-hidden="true" />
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

/** Case Studies dropdown: the studies featured on the Products page, with the same images. */
export function CaseStudiesMenu({ onNavigate }: MenuProps) {
  const studies = featuredStudy.studies.flatMap(({ id, image }) => {
    const study = caseStudiesData.find((s) => s.id === id);
    return study ? [{ id, image, name: study.name, tagline: study.tagline }] : [];
  });

  return (
    <div>
      <ul className={styles.studyGrid}>
        {studies.map((study) => (
          <li key={study.id}>
            <Link to={`/case-study/${study.id}`} className={styles.studyCard} onClick={onNavigate}>
              <span className={styles.studyImageWrap}>
                <CloudinaryImage
                  src={study.image}
                  widths={[240, 480]}
                  sizes="190px"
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
      <Link to="/case-studies" className={styles.allLink} onClick={onNavigate}>
        All case studies
        <FiArrowRight aria-hidden="true" />
      </Link>
    </div>
  );
}
