'use client';

import React, { useRef } from 'react';
import { useScroll, useTransform, motion, type MotionValue } from 'framer-motion';

export const ContainerScroll = ({
  titleComponent,
  children,
}: {
  titleComponent: string | React.ReactNode;
  children: React.ReactNode;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  const scaleDimensions = () => {
    return isMobile ? [0.85, 0.98] : [1.04, 1];
  };

  const rotate = useTransform(scrollYProgress, [0, 0.55], [20, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.55], scaleDimensions());
  const translate = useTransform(scrollYProgress, [0, 0.55], [0, -64]);

  return (
    <div
      className="flex items-center justify-center relative py-12 md:py-20 px-2 md:px-10"
      ref={containerRef}
    >
      <div
        className="w-full relative"
        style={{
          perspective: '1100px',
        }}
      >
        <Header translate={translate} titleComponent={titleComponent} />
        <Card rotate={rotate} translate={translate} scale={scale}>
          {children}
        </Card>
      </div>
    </div>
  );
};

export const Header = ({
  translate,
  titleComponent,
}: {
  translate: MotionValue<number>;
  titleComponent: string | React.ReactNode;
}) => {
  return (
    <motion.div
      style={{
        translateY: translate,
      }}
      className="max-w-5xl mx-auto text-center mb-10"
    >
      {titleComponent}
    </motion.div>
  );
};

export const Card = ({
  rotate,
  scale,
  children,
}: {
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
  translate: MotionValue<number>;
  children: React.ReactNode;
}) => {
  return (
    <motion.div
      style={{
        rotateX: rotate,
        scale,
        boxShadow:
          '0 0 #0000004d, 0 9px 20px #0000004a, 0 37px 37px #00000042, 0 84px 50px #00000026, 0 149px 60px #0000000a',
      }}
      className="max-w-5xl -mt-6 mx-auto w-full border-[3px] border-[#3A3A42] p-2.5 md:p-4 bg-[#141418] rounded-[32px] shadow-2xl"
    >
      <div className="h-full w-full overflow-hidden rounded-[22px] bg-[#0A0A0D]">
        {children}
      </div>
    </motion.div>
  );
};
