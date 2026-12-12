import React from 'react';

export const LocalDataFooter: React.FC = () => {
  return (
    <footer className="mt-auto w-full shrink-0 border-t border-[#1c2029]/80 bg-[#0d0f14] px-4 py-3.5 text-center sm:px-[24px]">
      <p className="mx-auto max-w-5xl text-[13.5px] leading-relaxed text-[#8d95a8]">
        Esta aplicación funciona de manera 100 % local. Los datos registrados pertenecen
        exclusivamente a la congregación local y su tratamiento es responsabilidad de cada iglesia
        conforme a sus directrices de Protección de Datos y a la normativa vigente.
      </p>
    </footer>
  );
};
