import { useNavigate } from 'react-router-dom';
import type { Product } from '../types';
import { useApp } from '../context/AppContext';
import ImageSkeleton from './ImageSkeleton';

interface ProductCardProps {
  product: Product;
  className?: string;
}

export default function ProductCard({ product, className = '' }: ProductCardProps) {
  const navigate = useNavigate();
  const { toggleWishlist, isWishlisted } = useApp();
  const wishlisted = isWishlisted(product.id);
  const discountPct = Math.round(((product.mrp - product.price) / product.mrp) * 100);
  const imageUrl = product.image || product.images?.[0] || '/placeholder.jpg';

  const handleWish = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  return (
    <div
      className={`product-card relative ${className}`}
      onClick={() => navigate(`/product/${product.id}`)}
    >
      {/* Image */}
      <div className="relative aspect-[3/4]" style={{ background: '#f2f4f3' }}>
        <ImageSkeleton
          src={imageUrl}
          alt={product.name}
          containerClassName="w-full h-full"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.is_new && (
            <span className="bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">NEW</span>
          )}
          {discountPct >= 10 && (
            <span className="bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{discountPct}% OFF</span>
          )}
        </div>

        {/* Wishlist btn */}
        <button
          onClick={handleWish}
          className="absolute top-2 right-2 w-8 h-8 bg-white/90 backdrop-blur rounded-full flex items-center justify-center shadow-sm active:scale-90 transition-transform"
        >
          <span className={`material-symbols-outlined text-lg ${wishlisted ? 'text-primary' : 'text-gray-400'}`}
            style={{ fontVariationSettings: wishlisted ? "'FILL' 1" : "'FILL' 0" }}>
            favorite
          </span>
        </button>
      </div>

      {/* Info */}
      <div className="p-2.5">
        <p className="text-[11px] truncate" style={{ color: '#9ca3af' }}>{product.subcategory || product.category}</p>
        <p className="text-[13px] font-semibold leading-tight line-clamp-2" style={{ color: '#2d3433' }}>{product.name}</p>
        <div className="flex items-center gap-1 mt-0.5">
          <span className="text-[13px] font-bold" style={{ color: '#2d3433' }}>₹{product.price.toLocaleString()}</span>
          {product.mrp > product.price && (
            <span className="text-[11px] line-through" style={{ color: '#9ca3af' }}>₹{product.mrp.toLocaleString()}</span>
          )}
        </div>
        {product.rating > 0 && (
          <div className="flex items-center gap-0.5 mt-0.5">
            <span className="text-yellow-400 text-[11px]">★</span>
            <span className="text-[11px]" style={{ color: '#9ca3af' }}>{product.rating} ({product.reviews})</span>
          </div>
        )}
      </div>
    </div>
  );
}
