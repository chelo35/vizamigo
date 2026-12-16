import { seoTitle, SEO_PROTECTED } from '../utils/seoText';
import React, { Suspense, lazy, useEffect } from 'react';
import { useI18n } from '../data/i18n';
import { Chip, Chips, Page } from './ui';
import { Icon } from './Icon';
import { guideIdsFor, getGuide, isGuideId } from '../data/guides';
import { isWtgId, wtgIdFor } from '../data/whereToGo';
import { GuideArticle } from './GuideArticle';

// Yasal sayfalar ayrı yüklenir; rehber sayfaları bu kodu (ve fotoğraf kaynak listesini) indirmez.
const LegalInfoModal = lazy(() => import('../components/LegalInfoModal').then((m) => ({ default: m.LegalInfoModal })));

export function useInfoGroups() {
  const { l, language } = useI18n();
  return [
    { id: 'guides', icon: 'passport', label: l('Güncel rehberler', 'Travel rules 2026', 'Reiseregeln 2026', 'Normas de viaje 2026', 'Правила въезда 2026', 'Regras de viagem 2026'), items: [wtgIdFor(new Date().getMonth() + 1), ...guideIdsFor(language).filter((g) => !isWtgId(g))].map((g) => [g, getGuide(g, language).short]) },
    { id: 'legal', icon: 'shield', label: l('Yasal', 'Legal', 'Rechtliches', 'Legal', 'Правовое', 'Jurídico'), items: [['terms', l('Kullanım koşulları', 'Terms', 'Nutzungsbedingungen', 'Términos', 'Условия', 'Termos')], ['privacy', l('Gizlilik', 'Privacy', 'Datenschutz', 'Privacidad', 'Конфиденциальность', 'Privacidade')], ['disclaimer', l('Sorumluluk reddi', 'Disclaimer', 'Haftung', 'Descargo', 'Отказ', 'Isenção')], ['kvkk_gdpr', 'KVKK & GDPR'], ['standards', l('Kaynaklar', 'Sources', 'Quellen', 'Fuentes', 'Источники', 'Fontes')], ['attributions', l('Görseller', 'Photos', 'Bilder', 'Fotos', 'Фото', 'Fotos')]] },
    { id: 'help', icon: 'sos', label: l('Destek', 'Support', 'Hilfe', 'Ayuda', 'Помощь', 'Ajuda'), items: [['appeals', l('Vize reddi itirazı', 'Visa appeals', 'Widerspruch', 'Apelación', 'Апелляция', 'Recurso')], ['passport_lost', l('Pasaport kaybı', 'Lost passport', 'Passverlust', 'Pasaporte perdido', 'Утеря', 'Passaporte perdido')], ['crisis', l('Kriz masası', 'Crisis desk', 'Krisenstab', 'Crisis', 'Кризис', 'Crises')], ['transit', l('Transit', 'Transit', 'Transit', 'Tránsito', 'Транзит', 'Trânsito')]] },
    { id: 'partners', icon: 'people', label: l('İş ortakları', 'Partners', 'Partner', 'Socios', 'Партнёры', 'Parceiros'), items: [['partners', l('Acenteler', 'Agencies', 'Agenturen', 'Agencias', 'Агентства', 'Agências')], ['airlines', l('Havayolları', 'Airlines', 'Airlines', 'Aerolíneas', 'Авиа', 'Companhias aéreas')], ['insurance', l('Sigorta', 'Insurance', 'Versicherung', 'Seguro', 'Страховка', 'Seguro')], ['community', l('Topluluk', 'Community', 'Community', 'Comunidad', 'Сообщество', 'Comunidade')], ['api', l('Kurumsal API', 'Business API', 'Business-API', 'API empresas', 'API', 'API para empresas')]] },
    { id: 'about', icon: 'info', label: l('Hakkımızda', 'About', 'Über uns', 'Nosotros', 'О нас', 'Quem somos'), items: [['mission', l('Hakkımızda', 'About Vizamigo', 'Über Vizamigo', 'Sobre Vizamigo', 'О Vizamigo', 'Sobre a Vizamigo')], ['standards', l('Bilgileri nasıl doğruluyoruz', 'How we verify', 'So prüfen wir', 'Cómo verificamos', 'Как мы проверяем', 'Como verificamos')], ['sustainability', l('Sürdürülebilirlik', 'Sustainability', 'Nachhaltigkeit', 'Sostenibilidad', 'Экология', 'Sustentabilidade')], ['careers', l('Kariyer', 'Careers', 'Karriere', 'Empleo', 'Карьера', 'Vagas')], ['press', l('İletişim', 'Contact', 'Kontakt', 'Contacto', 'Контакты', 'Contato')], ['backup', l('Veri yedeği', 'Backup', 'Backup', 'Copia', 'Копия', 'Backup')]] }
  ] as { id: string; icon: string; label: string; items: [string, string][] }[];
}

/** Bilgi merkezi: her konu kendi adresinde (/:dil/info/:sayfa), solda içindekiler. */
export const InfoPage: React.FC<{ page: string; onPage: (p: string) => void; onBack: () => void; onDataChanged: () => void }> = ({ page, onPage, onBack, onDataChanged }) => {
  const { l, language } = useI18n();
  const groups = useInfoGroups();
  const grp = groups.find((g) => g.items.some(([id]) => id === page)) || groups[0];
  const title = isGuideId(page) ? getGuide(page, language).title : grp.items.find(([id]) => id === page)?.[1] || grp.label;
  useEffect(() => {
    try {
      // rehberlerde prerender ile aynı kısa başlık (≤ 60)
      document.title = isGuideId(page) && !SEO_PROTECTED.has(`${language}/info/${page}`) ? seoTitle(title) : `${title} | Vizamigo`;
    } catch {}
  }, [title]);
  return (
    <Page
      eyebrow={`${l('Bilgi merkezi', 'Help centre', 'Hilfezentrum', 'Centro de ayuda', 'Справка', 'Central de ajuda')} · ${grp.label}`}
      title={title}
      words={['Help', 'Privacy', 'Sources', 'Support']}
      back={{ label: l('Keşfet', 'Explore', 'Entdecken', 'Explorar', 'Обзор', 'Explorar'), onClick: onBack }}
    >
      <div className="vz-info">
        <nav className="vz-info-nav" aria-label={l('Bilgi merkezi içindekiler', 'Help centre contents', 'Inhalt', 'Contenido', 'Содержание', 'Conteúdo')}>
          {groups.map((g) => (
            <div key={g.id} className="vz-info-grp">
              <span className="vz-info-grp-h"><Icon name={g.icon} size={16} />{g.label}</span>
              {g.items.map(([id, t]) => (
                <a
                  key={id}
                  href={`info/${id}`}
                  className={id === page ? 'on' : undefined}
                  aria-current={id === page ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onPage(id);
                  }}
                >
                  {t}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="vz-info-mnav">
          <Chips scroll>
            {grp.items.map(([id, t]) => <Chip key={id} on={id === page} onClick={() => onPage(id)}>{t}</Chip>)}
          </Chips>
          <Chips scroll>
            {groups.filter((g) => g.id !== grp.id).map((g) => <Chip key={g.id} icon={g.icon} onClick={() => onPage(g.items[0][0])}>{g.label}</Chip>)}
          </Chips>
        </div>
        <article className="vz-card vz-info-body">
          {isGuideId(page) ? <GuideArticle key={page} id={page} /> : <Suspense fallback={<div className="vz-muted" style={{ padding: 16 }}>…</div>}><LegalInfoModal key={page} isOpen embedded onClose={onBack} initialTab={page} onDataResetOrImported={onDataChanged} /></Suspense>}
        </article>
      </div>
    </Page>
  );
};
