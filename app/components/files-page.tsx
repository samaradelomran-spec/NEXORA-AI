"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, File as FileIcon, FileUp, LoaderCircle, Trash2 } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

type StoredFile = { name: string; signedUrl: string; createdAt?: string | null; size?: number; contentType?: string };

const words = {
 en:{back:"Back to workspace",kicker:"YOUR PRIVATE FILES",title:"Cloud storage",intro:"Upload project files and keep them in your account workspace.",noCloud:"Supabase is not configured",noCloudDesc:"A Supabase connection and storage bucket are required.",login:"Sign in first",loginDesc:"Files are private to each account.",loginLink:"Sign in",uploading:"Uploading file...",choose:"Choose a file to upload",formats:"Images, video, audio, or PDF · 100 MB maximum",files:"My files",fileCount:"files",loading:"Loading files...",noFiles:"No files saved",first:"Upload your first file to see it here.",deleteConfirm:"Delete this file?",delete:"Delete file",download:"Download file",file:"File",uploadSuccess:"File uploaded to cloud storage.",deleteSuccess:"File deleted.",tooLarge:"File exceeds the allowed size (100 MB).",uploadError:"Could not upload file: ",deleteError:"Could not delete file: ",loadError:"Could not open cloud storage. Create the nexora-files bucket and apply storage policies."},
 ar:{back:"العودة لمساحة العمل",kicker:"ملفاتك الخاصة",title:"التخزين السحابي",intro:"ارفع ملفات مشاريعك واحتفظ بها داخل مساحة حسابك.",noCloud:"Supabase غير مُعد",noCloudDesc:"يلزم إعداد الاتصال وقاعدة التخزين.",login:"سجّل الدخول أولاً",loginDesc:"الملفات محفوظة بشكل خاص لكل حساب.",loginLink:"تسجيل الدخول",uploading:"جارٍ رفع الملف...",choose:"اضغط لاختيار ملف ورفعه",formats:"صور، فيديو، صوت أو PDF · الحد الأقصى 100 ميغابايت",files:"ملفاتي",fileCount:"ملف",loading:"جارٍ تحميل الملفات...",noFiles:"لا توجد ملفات محفوظة",first:"ارفع أول ملف ليظهر هنا.",deleteConfirm:"هل تريد حذف هذا الملف؟",delete:"حذف الملف",download:"تنزيل الملف",file:"ملف",uploadSuccess:"تم رفع الملف وحفظه في التخزين السحابي.",deleteSuccess:"تم حذف الملف.",tooLarge:"حجم الملف أكبر من الحد المسموح (100 ميغابايت).",uploadError:"تعذر رفع الملف: ",deleteError:"تعذر حذف الملف: ",loadError:"تعذر فتح التخزين السحابي. تأكد من إنشاء bucket باسم nexora-files وتطبيق سياسات التخزين."},
 fr:{back:"Retour à l’espace de travail",kicker:"VOS FICHIERS PRIVÉS",title:"Stockage cloud",intro:"Téléversez les fichiers de vos projets et conservez-les dans votre compte.",noCloud:"Supabase n’est pas configuré",noCloudDesc:"Une connexion Supabase et un bucket de stockage sont nécessaires.",login:"Connectez-vous d’abord",loginDesc:"Les fichiers sont privés à chaque compte.",loginLink:"Se connecter",uploading:"Téléversement...",choose:"Choisir un fichier à téléverser",formats:"Images, vidéo, audio ou PDF · 100 Mo maximum",files:"Mes fichiers",fileCount:"fichiers",loading:"Chargement des fichiers...",noFiles:"Aucun fichier enregistré",first:"Téléversez votre premier fichier pour le voir ici.",deleteConfirm:"Supprimer ce fichier ?",delete:"Supprimer le fichier",download:"Télécharger le fichier",file:"Fichier",uploadSuccess:"Fichier téléversé dans le stockage cloud.",deleteSuccess:"Fichier supprimé.",tooLarge:"Le fichier dépasse la limite autorisée (100 Mo).",uploadError:"Impossible de téléverser le fichier : ",deleteError:"Impossible de supprimer le fichier : ",loadError:"Impossible d’ouvrir le stockage cloud. Créez le bucket nexora-files et appliquez les règles de stockage."},
 es:{back:"Volver al espacio de trabajo",kicker:"TUS ARCHIVOS PRIVADOS",title:"Almacenamiento en la nube",intro:"Sube archivos de tus proyectos y guárdalos en el espacio de tu cuenta.",noCloud:"Supabase no está configurado",noCloudDesc:"Se necesita una conexión Supabase y un bucket de almacenamiento.",login:"Inicia sesión primero",loginDesc:"Los archivos son privados para cada cuenta.",loginLink:"Iniciar sesión",uploading:"Subiendo archivo...",choose:"Selecciona un archivo para subir",formats:"Imágenes, vídeo, audio o PDF · máximo 100 MB",files:"Mis archivos",fileCount:"archivos",loading:"Cargando archivos...",noFiles:"No hay archivos guardados",first:"Sube tu primer archivo para verlo aquí.",deleteConfirm:"¿Eliminar este archivo?",delete:"Eliminar archivo",download:"Descargar archivo",file:"Archivo",uploadSuccess:"Archivo subido al almacenamiento en la nube.",deleteSuccess:"Archivo eliminado.",tooLarge:"El archivo supera el límite permitido (100 MB).",uploadError:"No se pudo subir el archivo: ",deleteError:"No se pudo eliminar el archivo: ",loadError:"No se pudo abrir el almacenamiento en la nube. Crea el bucket nexora-files y aplica las políticas."},
 de:{back:"Zurück zum Arbeitsbereich",kicker:"DEINE PRIVATEN DATEIEN",title:"Cloud-Speicher",intro:"Lade Projektdateien hoch und bewahre sie in deinem Konto auf.",noCloud:"Supabase ist nicht eingerichtet",noCloudDesc:"Eine Supabase-Verbindung und ein Speicher-Bucket sind erforderlich.",login:"Bitte zuerst anmelden",loginDesc:"Dateien sind für jedes Konto privat.",loginLink:"Anmelden",uploading:"Datei wird hochgeladen...",choose:"Datei zum Hochladen auswählen",formats:"Bilder, Video, Audio oder PDF · maximal 100 MB",files:"Meine Dateien",fileCount:"Dateien",loading:"Dateien werden geladen...",noFiles:"Keine Dateien gespeichert",first:"Lade deine erste Datei hoch, damit sie hier erscheint.",deleteConfirm:"Diese Datei löschen?",delete:"Datei löschen",download:"Datei herunterladen",file:"Datei",uploadSuccess:"Datei im Cloud-Speicher hochgeladen.",deleteSuccess:"Datei gelöscht.",tooLarge:"Die Datei überschreitet die zulässige Größe (100 MB).",uploadError:"Datei konnte nicht hochgeladen werden: ",deleteError:"Datei konnte nicht gelöscht werden: ",loadError:"Cloud-Speicher konnte nicht geöffnet werden. Erstelle den Bucket nexora-files und wende die Speicherregeln an."}
} as const;
export default function FilesPage() {
  const { locale, setLocale, isRtl } = useNexoraLocale();
  const t = words[locale];
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const supabase = getSupabaseBrowserClient();

  const loadFiles = useCallback(async (uid?: string) => {
    if (!supabase) { setLoading(false); return; }
    const id = uid || userId;
    if (!id) { setLoading(false); return; }
    const { data, error } = await supabase.storage.from("nexora-files").list(id + "/uploads", {
      limit: 50, sortBy: { column: "created_at", order: "desc" }
    });
    if (error) { setMessage("تعذر فتح التخزين السحابي. تأكد من إنشاء bucket باسم nexora-files وتطبيق سياسات التخزين."); setLoading(false); return; }
    const entries = (data || []).filter((item) => item.name && item.name !== ".emptyFolderPlaceholder");
    const mapped = await Promise.all(entries.map(async (item) => {
      const path = id + "/uploads/" + item.name;
      const { data: signed } = await supabase.storage.from("nexora-files").createSignedUrl(path, 3600);
      return { name: item.name, signedUrl: signed?.signedUrl || "", createdAt: item.created_at, size: item.metadata?.size, contentType: item.metadata?.mimetype };
    }));
    setFiles(mapped);
    setLoading(false);
  }, [supabase, userId]);

  useEffect(() => {
    async function init() {
      if (!supabase) { setLoading(false); return; }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      setUserId(user.id);
      await loadFiles(user.id);
    }
    void init();
  }, [supabase, loadFiles]);

  async function upload(file?: File) {
    if (!file || !supabase || !userId) return;
    if (file.size > 100 * 1024 * 1024) { setMessage("حجم الملف أكبر من الحد المسموح (100 ميغابايت)."); return; }
    setUploading(true); setMessage("");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100);
    const path = userId + "/uploads/" + Date.now() + "-" + safeName;
    const { error } = await supabase.storage.from("nexora-files").upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
    if (error) setMessage(t.uploadError + error.message);
    else { setMessage("تم رفع الملف وحفظه في التخزين السحابي."); await loadFiles(userId); }
    setUploading(false);
  }

  async function removeFile(name: string) {
    if (!supabase || !userId || !window.confirm("هل تريد حذف هذا الملف؟")) return;
    const { error } = await supabase.storage.from("nexora-files").remove([userId + "/uploads/" + name]);
    if (error) setMessage(t.deleteError + error.message);
    else { setMessage("تم حذف الملف."); await loadFiles(userId); }
  }

  return <main className="portal-shell" dir={isRtl ? "rtl" : "ltr"} lang={locale}>
    <header className="portal-top"><label className="nx-language-select"><span>{locale.toUpperCase()}</span><select value={locale} onChange={event=>setLocale(event.target.value as "en" | "ar" | "fr" | "es" | "de")} aria-label="Language"><option value="en">English</option><option value="ar">العربية</option><option value="fr">Français</option><option value="es">Español</option><option value="de">Deutsch</option></select></label><Link href="/workspace" className="portal-back"><ArrowLeft size={16} /> {t.back}</Link><span className="portal-brand">NEXORA <b>AI</b></span></header>
    <section className="portal-content">
      <div className="portal-heading"><div><span className="section-kicker">{t.kicker}</span><h1>{t.title}</h1><p>{t.intro}</p></div><span className="portal-heading-icon"><FileIcon size={25} /></span></div>
      {!supabase && <div className="engine-notice"><FileIcon size={18} /><div><b>{t.noCloud}</b><p>{t.noCloudDesc}</p></div></div>}
      {supabase && !userId && !loading && <div className="engine-notice"><FileIcon size={18} /><div><b>{t.login}</b><p>{t.loginDesc}</p><Link href="/login" className="projects-login-link">{t.loginLink}</Link></div></div>}
      <label className="file-upload-box"><input type="file" accept="image/*,video/mp4,video/webm,audio/mpeg,audio/wav,audio/mp4,application/pdf" disabled={!userId || uploading} onChange={(e) => { void upload(e.target.files?.[0]); e.currentTarget.value = ""; }} /><span>{uploading ? <LoaderCircle size={22} className="spin" /> : <FileUp size={22} />}</span><b>{uploading ? t.uploading : t.choose}</b><small>صور، فيديو، صوت أو PDF · الحد الأقصى 100 ميغابايت</small></label>
      {message && <p className="project-message">{message}</p>}
      <div className="project-list-heading"><h2>{t.files}</h2><span>{files.length} {t.fileCount}</span></div>
      {loading ? <p className="project-empty">{t.loading}</p> : files.length ? <div className="stored-file-list">{files.map((item) => <article className="stored-file" key={item.name}><span><FileIcon size={18} /></span><div><b>{item.name}</b><small>{item.contentType || "ملف"} · {item.size ? Math.round(item.size / 1024) + " KB" : "—"}</small></div><div className="stored-file-actions">{item.signedUrl && <a href={item.signedUrl} target="_blank" rel="noreferrer" aria-label={t.download}><Download size={16} /></a>}<button onClick={() => void removeFile(item.name)} aria-label={t.delete}><Trash2 size={16} /></button></div></article>)}</div> : <div className="project-empty"><FileIcon size={28} /><b>{t.noFiles}</b><span>{t.first}</span></div>}
    </section>
  </main>;
}
