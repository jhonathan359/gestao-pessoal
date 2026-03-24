import { useRef } from 'react';
import { ImagePlus, X } from 'lucide-react';

const compress = (file, maxSize = 64) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio  = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width  = img.width  * ratio;
        canvas.height = img.height * ratio;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

export const ImageUpload = ({ value, onChange, size = 40 }) => {
  const ref = useRef(null);

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const base64 = await compress(file);
    onChange(base64);
    e.target.value = '';
  };

  return (
    <div className="relative inline-flex flex-shrink-0" style={{ width: size, height: size }}>
      <button
        type="button"
        onClick={() => ref.current?.click()}
        title="Adicionar imagem"
        className="
          w-full h-full rounded-xl overflow-hidden border-2 border-dashed
          border-slate-300 dark:border-slate-600
          hover:border-emerald-400 dark:hover:border-emerald-500
          bg-slate-50 dark:bg-slate-700/40
          flex items-center justify-center
          transition-all duration-150 cursor-pointer group
        "
      >
        {value ? (
          <img src={value} alt="" className="w-full h-full object-cover" />
        ) : (
          <ImagePlus
            size={size > 32 ? 16 : 12}
            strokeWidth={2}
            className="text-slate-400 group-hover:text-emerald-500 transition-colors"
          />
        )}
      </button>

      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          title="Remover imagem"
          className="
            absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full
            bg-red-500 text-white
            flex items-center justify-center
            hover:bg-red-600 transition-colors cursor-pointer
            shadow-sm
          "
        >
          <X size={9} strokeWidth={3} />
        </button>
      )}

      <input ref={ref} type="file" accept="image/*" onChange={handleFile} className="hidden" />
    </div>
  );
};
