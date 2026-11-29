"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, FolderKanban, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

type Project = { id: string; name: string; description: string | null; project_type: string; created_at: string; updated_at: string; content?: { source?: string; studio?: string; title?: string; prompt?: string; resolution?: string } | null };

const words = {
 en:{back:"Back to workspace",kicker:"YOUR PROJECT SPACE",title:"My projects",intro:"Create, organize, and save projects in your account database.",noCloud:"Cloud connection is not configured",noCloudDesc:"Configure Supabase in the runtime environment to save projects to your account. They will not be stored in the cloud until then.",login:"Sign in first",loginDesc:"You need an account to access your private projects.",loginLink:"Go to sign in",newProject:"New project",name:"Project name",nameHint:"e.g. My online store",type:"Project type",general:"General",web:"Website or app",game:"Game",image:"Images and design",video:"Video or film",audio:"Audio",description:"Short description",descriptionHint:"What is this project about?",save:"Save project",saving:"Saving...",allProjects:"All projects",projectCount:"projects",loading:"Loading projects...",noDescription:"No description yet.",hideDraft:"Hide draft",showDraft:"View draft",resolution:"Target resolution",noProjects:"No projects saved yet",first:"Create your first project using the form above.",saved:"Project saved to the cloud database.",deleted:"Project deleted.",deleteConfirm:"Delete this project?",loadError:"Could not load projects: ",saveError:"Could not save project: ",deleteError:"Could not delete project: ",draftTitle:"Draft details"},
 ar:{back:"العودة لمساحة العمل",kicker:"مساحة مشاريعك",title:"مشاريعي",intro:"أنشئ مشاريعك ونظّمها واحفظها في قاعدة بيانات حسابك.",noCloud:"الاتصال السحابي غير مُعد",noCloudDesc:"أضف إعدادات Supabase في بيئة التشغيل حتى تتمكن من حفظ المشاريع بحسابك. لن تُحفظ هذه البيانات سحابياً قبل ذلك.",login:"سجّل الدخول أولاً",loginDesc:"تحتاج إلى حساب للدخول إلى مشاريعك الخاصة.",loginLink:"الانتقال إلى تسجيل الدخول",newProject:"مشروع جديد",name:"اسم المشروع",nameHint:"مثلاً: متجري الإلكتروني",type:"نوع المشروع",general:"عام",web:"موقع أو تطبيق",game:"لعبة",image:"صور وتصميم",video:"فيديو أو فيلم",audio:"صوت",description:"وصف مختصر",descriptionHint:"ما فكرة هذا المشروع؟",save:"حفظ المشروع",saving:"جارٍ الحفظ...",allProjects:"كل المشاريع",projectCount:"مشروع",loading:"جارٍ تحميل المشاريع...",noDescription:"لا يوجد وصف لهذا المشروع بعد.",hideDraft:"إخفاء المسودة",showDraft:"عرض المسودة",resolution:"الدقة المستهدفة",noProjects:"لا توجد مشاريع محفوظة بعد",first:"أنشئ أول مشروع لك من النموذج أعلاه.",saved:"تم حفظ المشروع في قاعدة البيانات السحابية.",deleted:"تم حذف المشروع.",deleteConfirm:"هل تريد حذف هذا المشروع؟",loadError:"تعذر تحميل المشاريع: ",saveError:"لم يتم حفظ المشروع: ",deleteError:"تعذر حذف المشروع: ",draftTitle:"تفاصيل المسودة"},
 fr:{back:"Retour à l’espace de travail",kicker:"VOTRE ESPACE PROJETS",title:"Mes projets",intro:"Créez, organisez et enregistrez vos projets dans votre base de données.",noCloud:"Connexion cloud non configurée",noCloudDesc:"Configurez Supabase pour enregistrer vos projets dans votre compte. Ils ne seront pas stockés dans le cloud avant cela.",login:"Connectez-vous d’abord",loginDesc:"Un compte est nécessaire pour accéder à vos projets privés.",loginLink:"Aller à la connexion",newProject:"Nouveau projet",name:"Nom du projet",nameHint:"ex. Ma boutique en ligne",type:"Type de projet",general:"Général",web:"Site ou application",game:"Jeu",image:"Images et design",video:"Vidéo ou film",audio:"Audio",description:"Description courte",descriptionHint:"Quel est le sujet du projet ?",save:"Enregistrer le projet",saving:"Enregistrement...",allProjects:"Tous les projets",projectCount:"projets",loading:"Chargement des projets...",noDescription:"Aucune description pour le moment.",hideDraft:"Masquer le brouillon",showDraft:"Voir le brouillon",resolution:"Résolution cible",noProjects:"Aucun projet enregistré",first:"Créez votre premier projet avec le formulaire ci-dessus.",saved:"Projet enregistré dans la base cloud.",deleted:"Projet supprimé.",deleteConfirm:"Supprimer ce projet ?",loadError:"Impossible de charger les projets : ",saveError:"Impossible d’enregistrer le projet : ",deleteError:"Impossible de supprimer le projet : ",draftTitle:"Détails du brouillon"},
 es:{back:"Volver al espacio de trabajo",kicker:"TU ESPACIO DE PROYECTOS",title:"Mis proyectos",intro:"Crea, organiza y guarda proyectos en la base de datos de tu cuenta.",noCloud:"La conexión en la nube no está configurada",noCloudDesc:"Configura Supabase para guardar proyectos en tu cuenta. Hasta entonces no se guardarán en la nube.",login:"Inicia sesión primero",loginDesc:"Necesitas una cuenta para acceder a tus proyectos privados.",loginLink:"Ir al inicio de sesión",newProject:"Nuevo proyecto",name:"Nombre del proyecto",nameHint:"p. ej. Mi tienda online",type:"Tipo de proyecto",general:"General",web:"Sitio web o aplicación",game:"Juego",image:"Imágenes y diseño",video:"Vídeo o película",audio:"Audio",description:"Descripción breve",descriptionHint:"¿De qué trata este proyecto?",save:"Guardar proyecto",saving:"Guardando...",allProjects:"Todos los proyectos",projectCount:"proyectos",loading:"Cargando proyectos...",noDescription:"Aún no hay descripción.",hideDraft:"Ocultar borrador",showDraft:"Ver borrador",resolution:"Resolución objetivo",noProjects:"Aún no hay proyectos guardados",first:"Crea tu primer proyecto con el formulario anterior.",saved:"Proyecto guardado en la base de datos en la nube.",deleted:"Proyecto eliminado.",deleteConfirm:"¿Quieres eliminar este proyecto?",loadError:"No se pudieron cargar los proyectos: ",saveError:"No se pudo guardar el proyecto: ",deleteError:"No se pudo eliminar el proyecto: ",draftTitle:"Detalles del borrador"},
 de:{back:"Zurück zum Arbeitsbereich",kicker:"DEIN PROJEKTBEREICH",title:"Meine Projekte",intro:"Erstelle, organisiere und speichere Projekte in deiner Kontodatenbank.",noCloud:"Cloud-Verbindung ist nicht eingerichtet",noCloudDesc:"Richte Supabase ein, um Projekte in deinem Konto zu speichern. Bis dahin werden sie nicht in der Cloud gespeichert.",login:"Bitte zuerst anmelden",loginDesc:"Du benötigst ein Konto für den Zugriff auf deine privaten Projekte.",loginLink:"Zur Anmeldung",newProject:"Neues Projekt",name:"Projektname",nameHint:"z. B. Mein Online-Shop",type:"Projekttyp",general:"Allgemein",web:"Website oder App",game:"Spiel",image:"Bilder und Design",video:"Video oder Film",audio:"Audio",description:"Kurzbeschreibung",descriptionHint:"Worum geht es in diesem Projekt?",save:"Projekt speichern",saving:"Wird gespeichert...",allProjects:"Alle Projekte",projectCount:"Projekte",loading:"Projekte werden geladen...",noDescription:"Noch keine Beschreibung.",hideDraft:"Entwurf ausblenden",showDraft:"Entwurf ansehen",resolution:"Zielauflösung",noProjects:"Noch keine Projekte gespeichert",first:"Erstelle dein erstes Projekt mit dem Formular oben.",saved:"Projekt in der Cloud-Datenbank gespeichert.",deleted:"Projekt gelöscht.",deleteConfirm:"Möchtest du dieses Projekt löschen?",loadError:"Projekte konnten nicht geladen werden: ",saveError:"Projekt konnte nicht gespeichert werden: ",deleteError:"Projekt konnte nicht gelöscht werden: ",draftTitle:"Entwurfsdetails"}
} as const;
export default function ProjectsPage() {
  const { locale, setLocale, isRtl } = useNexoraLocale();
  const t = words[locale];
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("general");
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [openProject, setOpenProject] = useState<string | null>(null);
  const supabase = getSupabaseBrowserClient();

  const loadProjects = useCallback(async () => {
    if (!supabase) { setLoading(false); return; }
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setUserId(null); setLoading(false); return; }
    setUserId(user.id);
    const { data, error } = await supabase.from("projects").select("id,name,description,project_type,created_at,updated_at,content").order("updated_at", { ascending: false });
    if (error) setMessage(t.loadError + error.message);
    else setProjects((data || []) as Project[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void loadProjects(); }, [loadProjects]);

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userId || !name.trim()) return;
    setSaving(true); setMessage("");
    const { data, error } = await supabase.from("projects").insert({
      owner_id: userId, name: name.trim(), description: description.trim(),
      project_type: type, content: {}
    }).select("id,name,description,project_type,created_at,updated_at,content").single();
    if (error) setMessage(t.saveError + error.message);
    else { setProjects((current) => [data as Project, ...current]); setName(""); setDescription(""); setType("general"); setMessage("تم حفظ المشروع في قاعدة البيانات السحابية."); }
    setSaving(false);
  }

  async function deleteProject(id: string) {
    if (!supabase || !window.confirm("هل تريد حذف هذا المشروع؟")) return;
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) setMessage(t.deleteError + error.message);
    else { setProjects((current) => current.filter((project) => project.id !== id)); setMessage("تم حذف المشروع."); }
  }

  return <main className="portal-shell" dir={isRtl ? "rtl" : "ltr"} lang={locale}>
    <header className="portal-top"><label className="nx-language-select"><span>{locale.toUpperCase()}</span><select value={locale} onChange={event=>setLocale(event.target.value as "en" | "ar" | "fr" | "es" | "de")} aria-label="Language"><option value="en">English</option><option value="ar">العربية</option><option value="fr">Français</option><option value="es">Español</option><option value="de">Deutsch</option></select></label><Link href="/workspace" className="portal-back"><ArrowLeft size={16} /> {t.back}</Link><span className="portal-brand">NEXORA <b>AI</b></span></header>
    <section className="portal-content">
      <div className="portal-heading"><div><span className="section-kicker">{t.kicker}</span><h1>{t.title}</h1><p>{t.intro}</p></div><span className="portal-heading-icon"><FolderKanban size={25} /></span></div>
      {!supabase && <div className="engine-notice"><FolderKanban size={19} /><div><b>{t.noCloud}</b><p>{t.noCloudDesc}</p></div></div>}
      {supabase && !userId && !loading && <div className="engine-notice"><FolderKanban size={19} /><div><b>{t.login}</b><p>{t.loginDesc}</p><Link href="/login" className="projects-login-link">{t.loginLink}</Link></div></div>}
      <form className="project-create" onSubmit={createProject}>
        <h2><Plus size={18} /> {t.newProject}</h2>
        <div className="project-form-grid"><label>{t.name}<input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.nameHint} required disabled={!userId} /></label><label>{t.type}<select value={type} onChange={(e) => setType(e.target.value)} disabled={!userId}><option value="general">{t.general}</option><option value="web">{t.web}</option><option value="game">{t.game}</option><option value="image">{t.image}</option><option value="video">{t.video}</option><option value="audio">{t.audio}</option></select></label></div>
        <label className="project-description">{t.description}<textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t.descriptionHint} disabled={!userId} /></label>
        <button className="project-submit" type="submit" disabled={!userId || saving || !name.trim()}>{saving ? <LoaderCircle size={16} className="spin" /> : <Plus size={16} />}{saving ? t.saving : t.save}</button>
      </form>
      {message && <p className="project-message" role="status">{message}</p>}
      <div className="project-list-heading"><h2>{t.allProjects}</h2><span>{projects.length} {t.projectCount}</span></div>
      {loading ? <p className="project-empty">{t.loading}</p> : projects.length ? <div className="project-grid">{projects.map((project) => <article className="project-card" key={project.id}><div className="project-card-top"><span><FolderKanban size={19} /></span><button onClick={() => void deleteProject(project.id)} aria-label={t.deleteConfirm}><Trash2 size={16} /></button></div><h3>{project.name}</h3><p>{project.description || "لا يوجد وصف لهذا المشروع بعد."}</p><small>{project.project_type} · {new Date(project.updated_at).toLocaleDateString(locale)}</small>{project.content?.prompt && <button className="project-submit" type="button" onClick={() => setOpenProject(openProject === project.id ? null : project.id)}><Eye size={15} />{openProject === project.id ? t.hideDraft : t.showDraft}</button>}{openProject === project.id && project.content?.prompt && <div className="project-draft-detail"><b>{project.content.title || "تفاصيل المسودة"}</b><p>{project.content.prompt}</p>{project.content.resolution && <small>{t.resolution}: {project.content.resolution}</small>}</div>}</article>)}</div> : <div className="project-empty"><FolderKanban size={28} /><b>{t.noProjects}</b><span>{t.first}</span></div>}
    </section>
  </main>;
}
