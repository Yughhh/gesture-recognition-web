/**
 * FeatureCard.jsx - Displays a single app feature in onboarding
 */
import { motion } from 'framer-motion';

export default function FeatureCard({ icon: Icon, title, description, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.6 }}
      className="bg-[#141418]/80 backdrop-blur-xl border border-white/10 p-6 rounded-3xl group hover:border-cyan-500/30 transition-all shadow-2xl"
    >
      <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 flex items-center justify-center mb-4 group-hover:bg-cyan-500/20 transition-colors">
        <Icon className="text-cyan-400" size={24} />
      </div>
      <h3 className="text-white font-bold text-lg mb-2">{title}</h3>
      <p className="text-white/50 text-sm leading-relaxed">{description}</p>
    </motion.div>
  );
}
