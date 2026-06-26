import { useInvitation } from '@/contexts/InvitationContext';
import { isBuiltinCategory } from '@/types/invitation';

export default function CategoryTabs() {
  const { currentCategory, setCurrentCategory, allCategories, customTemplateNames } = useInvitation();

  return (
    <div className="flex flex-wrap gap-2 px-4 py-3">
      {allCategories.map(cat => {
        const displayLabel = customTemplateNames[cat.id] || cat.label;
        const isCustom = !isBuiltinCategory(cat.id);
        const isActive = currentCategory === cat.id;

        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCurrentCategory(cat.id)}
            className={[
              'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 whitespace-nowrap',
              isActive
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/25'
                : 'glass-btn text-secondary-foreground hover:text-foreground hover:shadow-sm',
            ].join(' ')}
          >
            {displayLabel}
            {isCustom && (
              <span className={[
                'inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] leading-none',
                isActive
                  ? 'bg-white/20 text-white'
                  : 'bg-primary/20 text-primary',
              ].join(' ')}>
                +
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
