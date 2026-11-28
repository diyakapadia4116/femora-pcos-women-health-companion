import React from 'react';
import PageContainer from './PageContainer';

const CardBlock = ({ className = '', children }) => (
  <div className={`bg-white rounded-3xl border border-slate-200/80 overflow-hidden ${className}`}>
    {children}
  </div>
);

/**
 * Route-matched layout skeleton used both for React.lazy Suspense fallbacks
 * and initial page data fetches so height transitions stay near zero CLS.
 */
export default function PageSkeleton({ variant = 'dashboard' }) {
  const isNarrow = variant === 'reports' || variant === 'profile';

  return (
    <PageContainer width={isNarrow ? '4xl' : '7xl'} className="animate-pulse">
      <div
        role="status"
        aria-busy="true"
        aria-label={`Loading ${variant}`}
        className="space-y-6 sm:space-y-8"
      >
        {variant === 'dashboard' && (
          <>
            <CardBlock className="h-[200px] sm:h-[172px] xl:h-[118px] p-5 sm:p-8">
              <div className="h-4 w-28 bg-slate-100 rounded-full" />
              <div className="h-7 w-56 max-w-full bg-slate-100 rounded-xl mt-3" />
            </CardBlock>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
              {[1, 2, 3, 4].map((i) => (
                <CardBlock key={i} className="h-[204px] sm:h-[224px] xl:h-[260px] p-5 sm:p-6">
                  <div className="h-9 w-9 bg-slate-100 rounded-xl" />
                  <div className="h-7 w-24 bg-slate-100 rounded-lg mt-4" />
                  <div className="h-3 w-32 bg-slate-100 rounded mt-3" />
                </CardBlock>
              ))}
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
              <CardBlock className="xl:col-span-8 h-[784px] sm:h-[611px] xl:h-[687px]" />
              <CardBlock className="xl:col-span-4 h-[420px] sm:h-[428px] xl:h-[687px]" />
            </div>
          </>
        )}

        {variant === 'cycle' && (
          <>
            <CardBlock className="h-[266px] sm:h-[198px] xl:h-[178px] p-5 sm:p-8">
              <div className="h-4 w-32 bg-slate-100 rounded-full" />
              <div className="h-7 w-48 max-w-full bg-slate-100 rounded-xl mt-3" />
            </CardBlock>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              {[1, 2, 3].map((i) => (
                <CardBlock key={i} className="h-[147px] sm:h-[175px] xl:h-[159px] p-5 sm:p-6">
                  <div className="h-3 w-24 bg-slate-100 rounded" />
                  <div className="h-7 w-20 bg-slate-100 rounded-lg mt-4" />
                </CardBlock>
              ))}
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
              <CardBlock className="xl:col-span-7 h-[533px] sm:h-[576px] xl:h-[1044px]" />
              <CardBlock className="xl:col-span-5 h-[1028px] sm:h-[919px] xl:h-[1044px]" />
            </div>
          </>
        )}

        {variant === 'symptoms' && (
          <>
            <CardBlock className="h-[202px] sm:h-[178px] xl:h-[158px] p-5 sm:p-8">
              <div className="h-4 w-32 bg-slate-100 rounded-full" />
              <div className="h-7 w-52 max-w-full bg-slate-100 rounded-xl mt-3" />
            </CardBlock>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
              <CardBlock className="xl:col-span-7 h-[1836px] sm:h-[1707px] xl:h-[1682px]" />
              <CardBlock className="xl:col-span-5 h-[877px] sm:h-[854px] xl:h-[1682px]" />
            </div>
          </>
        )}

        {variant === 'lifestyle' && (
          <>
            <CardBlock className="h-[238px] sm:h-[178px] p-5 sm:p-8">
              <div className="h-4 w-36 bg-slate-100 rounded-full" />
              <div className="h-7 w-52 max-w-full bg-slate-100 rounded-xl mt-3" />
            </CardBlock>
            <CardBlock className="h-[1486px] sm:h-[871px] xl:h-[492px]" />
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
              <CardBlock className="xl:col-span-6 h-[380px] sm:h-[368px] xl:h-[374px]" />
              <CardBlock className="xl:col-span-6 h-[366px] sm:h-[374px] xl:h-[374px]" />
            </div>
            <CardBlock className="h-[496px] sm:h-[368px] xl:h-[255px]" />
          </>
        )}

        {variant === 'analytics' && (
          <>
            <CardBlock className="h-[186px] sm:h-[174px] xl:h-[154px] p-5 sm:p-8">
              <div className="h-4 w-32 bg-slate-100 rounded-full" />
              <div className="h-7 w-56 max-w-full bg-slate-100 rounded-xl mt-3" />
            </CardBlock>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <CardBlock key={i} className="h-[115px] xl:h-[131px] p-5">
                  <div className="h-3 w-20 bg-slate-100 rounded" />
                  <div className="h-7 w-16 bg-slate-100 rounded-lg mt-4" />
                </CardBlock>
              ))}
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
              <CardBlock className="xl:col-span-7 h-[374px] sm:h-[414px]" />
              <CardBlock className="xl:col-span-5 h-[358px] sm:h-[414px]" />
            </div>
            <CardBlock className="h-[370px] sm:h-[350px]" />
          </>
        )}

        {variant === 'risk' && (
          <>
            <CardBlock className="h-[244px] sm:h-[202px] xl:h-[182px] p-5 sm:p-8">
              <div className="h-4 w-32 bg-slate-100 rounded-full" />
              <div className="h-7 w-60 max-w-full bg-slate-100 rounded-xl mt-3" />
            </CardBlock>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
              <CardBlock className="xl:col-span-7 h-[1163px] sm:h-[868px] xl:h-[1036px]" />
              <CardBlock className="xl:col-span-5 h-[932px] sm:h-[878px] xl:h-[1036px]" />
            </div>
          </>
        )}

        {variant === 'personalized' && (
          <>
            <CardBlock className="h-[404px] sm:h-[284px] xl:h-[268px] p-5 sm:p-8">
              <div className="h-4 w-32 bg-slate-100 rounded-full" />
              <div className="h-7 w-60 max-w-full bg-slate-100 rounded-xl mt-3" />
            </CardBlock>
            <div className="h-[44px] w-full max-w-lg bg-white rounded-2xl border border-slate-200/80" />
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
              <CardBlock className="xl:col-span-8 h-[1271px] sm:h-[936px] xl:h-[995px]" />
              <CardBlock className="xl:col-span-4 h-[650px] sm:h-[607px] xl:h-[995px]" />
            </div>
          </>
        )}

        {variant === 'reports' && (
          <>
            <CardBlock className="h-[318px] sm:h-[286px] xl:h-[198px] p-5 sm:p-6">
              <div className="h-4 w-32 bg-slate-100 rounded-full" />
              <div className="h-7 w-60 max-w-full bg-slate-100 rounded-xl mt-3" />
            </CardBlock>
            <CardBlock className="h-[1900px] sm:h-[1941px] xl:h-[1925px]" />
            <CardBlock className="h-[278px] sm:h-[242px]" />
          </>
        )}

        {variant === 'profile' && (
          <>
            <CardBlock className="h-[202px] sm:h-[158px] p-5 sm:p-8">
              <div className="h-4 w-32 bg-slate-100 rounded-full" />
              <div className="h-7 w-44 max-w-full bg-slate-100 rounded-xl mt-3" />
            </CardBlock>
            <CardBlock className="h-[1665px] sm:h-[992px] xl:h-[967px]" />
          </>
        )}
      </div>
    </PageContainer>
  );
}
