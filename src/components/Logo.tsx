import emblem from '../assets/emblem.jpg';
import brand from '../assets/brand.jpg';

/** The logo without its lettering. It has its own near-black background, matched to the app's. */
export const Emblem = ({ className }: { className?: string }) => <img src={emblem} width={728} height={488} alt="Away Gains" className={className} />;

/** The full logo with the name. */
export const Brand = ({ className }: { className?: string }) => <img src={brand} width={847} height={376} alt="Away Gains. Train, fuel, perform." className={className} />;
