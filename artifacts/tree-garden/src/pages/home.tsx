import { useState, useCallback } from 'react';
import { Droplet } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { TreeScene } from '@/components/TreeScene';

export default function Home() {
  const [waterCount, setWaterCount] = useState(0);
  const [growthLabels, setGrowthLabels] = useState<{id: number, text: string, x: number, y: number}[]>([]);

  const getGrowthStage = (count: number) => {
    if (count <= 2) return '새싹';
    if (count <= 5) return '묘목';
    if (count <= 9) return '어린나무';
    return '성목';
  };

  const handleWater = useCallback(() => {
    setWaterCount(prev => prev + 1);
    
    // Add floating label animation near center of screen
    const id = Date.now();
    const x = window.innerWidth / 2 + (Math.random() * 80 - 40);
    const y = window.innerHeight / 2 - 80 + (Math.random() * 40 - 20);
    
    setGrowthLabels(prev => [...prev, { id, text: '쑥쑥 자라는 중!', x, y }]);
    
    // Cleanup floating label after animation finishes
    setTimeout(() => {
      setGrowthLabels(prev => prev.filter(label => label.id !== id));
    }, 2000);
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gradient-to-b from-[#e0f2f1] to-[#a5d6a7]">
      {/* 3D Scene Layer */}
      <TreeScene waterCount={waterCount} />

      {/* Floating Growth Labels Overlay */}
      <AnimatePresence>
        {growthLabels.map(label => (
          <motion.div
            key={label.id}
            initial={{ opacity: 0, y: label.y, x: label.x, scale: 0.8 }}
            animate={{ opacity: 1, y: label.y - 120, scale: 1.1 }}
            exit={{ opacity: 0, scale: 1 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="absolute z-20 pointer-events-none font-korean font-bold text-teal-800 text-xl md:text-2xl drop-shadow-md"
          >
            {label.text}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Floating UI Panel */}
      <div className="absolute top-1/2 left-4 md:left-12 -translate-y-1/2 z-10 w-[280px] md:w-[320px]">
        <div className="backdrop-blur-xl bg-white/40 border border-white/60 p-6 md:p-8 rounded-[2rem] shadow-2xl shadow-teal-900/10 flex flex-col items-center">
          <h1 className="text-2xl md:text-3xl font-bold text-teal-950 mb-8 font-korean tracking-tight">나의 반려나무</h1>
          
          <div className="w-full flex flex-col gap-4 mb-10">
            <div className="bg-white/60 rounded-2xl p-4 md:p-5 flex justify-between items-center shadow-sm backdrop-blur-md">
              <span className="text-teal-900/80 font-semibold font-korean text-sm">성장 단계</span>
              <span className="bg-teal-700 text-teal-50 px-4 py-1.5 rounded-full text-sm font-bold font-korean shadow-inner">
                {getGrowthStage(waterCount)}
              </span>
            </div>
            <div className="bg-white/60 rounded-2xl p-4 md:p-5 flex justify-between items-center shadow-sm backdrop-blur-md">
              <span className="text-teal-900/80 font-semibold font-korean text-sm">물준 횟수</span>
              <span className="text-teal-950 font-extrabold font-korean text-lg md:text-xl">{waterCount}번</span>
            </div>
          </div>

          <button 
            onClick={handleWater}
            className="group relative flex items-center justify-center gap-3 bg-gradient-to-b from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 active:scale-[0.97] transition-all duration-300 text-white px-8 py-4 md:py-5 rounded-2xl w-full shadow-lg shadow-teal-700/30 font-korean font-bold text-lg md:text-xl overflow-hidden border border-teal-400/50"
          >
            <div className="absolute inset-0 bg-white/20 translate-y-[100%] group-hover:translate-y-[0%] transition-transform duration-300 ease-out" />
            <Droplet className="w-5 h-5 md:w-6 md:h-6 fill-white/30 relative z-10 group-hover:animate-bounce" />
            <span className="relative z-10 drop-shadow-sm">물주기</span>
          </button>
        </div>
      </div>
    </div>
  );
}
