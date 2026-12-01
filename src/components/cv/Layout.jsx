import Navbar from "./Navbar";
import Footer from "./Footer";
import PlayerBar, { PlayerSpacer } from "./PlayerBar";
import PlayChoiceModal from "./PlayChoiceModal";
import CampaignBanner from "./CampaignBanner";
import ShowBanner from "./ShowBanner";
import HalloweenLayer from "./halloween/HalloweenLayer";
import FiestasPageDecor from "./fiestas/FiestasPageDecor";
import FiestasIntro from "./fiestas/FiestasIntro";
import FiestasLayer from "./fiestas/FiestasLayer";
import { Pino } from "./fiestas/FiestasArt";
import { Cat } from "./halloween/HalloweenArt";
import { Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { MusicPlayerProvider } from "@/context/MusicPlayerContext";
import { useHalloween } from "@/lib/halloween";
import { useFiestas } from "@/lib/fiestas";

export default function Layout() {
  // true solo del 19/10 al 31/10 (ver src/lib/halloween.js)
  const halloween = useHalloween();
  // true del 8/12 al 10/1 (ver src/lib/fiestas.js); Halloween tiene prioridad si alguien fuerza los dos en modo prueba
  const fiestas = useFiestas() && !halloween;
  // en la Home el hero va pegado a la navbar; en el resto damos aire para la guirnalda
  const isHome = useLocation().pathname === "/";

  return (
    <MusicPlayerProvider>
      <div className={`min-h-screen flex flex-col relative isolate ${halloween ? "hw-bg" : fiestas && !isHome ? "fi-bg" : "bg-white"}`}>
        {fiestas && !isHome && <FiestasPageDecor />}
        <CampaignBanner />
        {/* display:contents => no cambia el layout; solo sirve para vestir la navbar en Halloween */}
        <div className={`${fiestas ? "fi-nav" : "hw-nav"} contents`}>
          <Navbar />
        </div>
        <main className={`flex-1 ${(halloween || fiestas) && !isHome ? "pt-[6.5rem]" : "pt-16"}`}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {/* aviso del próximo show: va dentro del contenido para que no lo tape la navbar fija */}
            <ShowBanner />
            <Outlet />
          </motion.div>
        </main>

        {/* gato negro sentado sobre el footer */}
        {halloween && (
          <div className="relative h-0 z-10 pointer-events-none" aria-hidden="true">
            <Cat className="absolute right-4 md:right-10 bottom-0 w-16 md:w-20 h-auto" />
          </div>
        )}

        {/* pinitos con luces sentados sobre el footer */}
        {fiestas && (
          <div className="relative h-0 z-10 pointer-events-none" aria-hidden="true">
            <Pino className="absolute left-3 md:left-10 bottom-0 w-14 md:w-20 h-auto" />
            <Pino className="absolute right-3 md:right-10 bottom-0 w-12 md:w-16 h-auto" />
          </div>
        )}

        <Footer />
        <PlayerSpacer />
        <PlayerBar />
        <PlayChoiceModal />
        {halloween && <HalloweenLayer />}
        {fiestas && <FiestasLayer isHome={isHome} />}
        {fiestas && <FiestasIntro />}
      </div>
    </MusicPlayerProvider>
  );
}
