/* Italian texts for the parts of the site built by JavaScript.
   Loaded only by the pages in it/, after tools.js and before main.js. */
window.I18N = {
  'Close': 'Chiudi',
  'Recommendation letter': 'Lettera di referenze',
  'Download PDF': 'Scarica PDF',
  'Scroll': 'Scorri',
  'Switch to light mode': 'Passa al tema chiaro',
  'Switch to dark mode': 'Passa al tema scuro'
};

/* Tool descriptions, by the "file" key used in tools.js. */
(function () {
  var D = {
    figma: 'Per progettare schermate e prototipi cliccabili prima di iniziare lo sviluppo.',
    miro: 'Per mappare i flussi utente e condurre workshop su una lavagna online condivisa.',
    jira: 'Per seguire attività, sprint e bug e rilasciare a cicli brevi.',
    obsidian: 'Per tenere note e documentazione collegate in un’unica knowledge base personale.',
    calendly: 'Per far prenotare una call con me senza scambi infiniti di email.',
    powerbi: 'Per trasformare i numeri in dashboard che chi decide legge a colpo d’occhio.',
    excel: 'Per analisi veloci, modelli e report su dati tabellari.',
    powerpoint: 'Per raccontare un prodotto o una strategia con slide chiare.',
    googlesheets: 'Fogli condivisi per monitorare, pianificare e fare analisi leggere.',
    googleanalytics: 'Per capire da dove arrivano i visitatori e dove abbandonano.',
    metabase: 'Per interrogare i dati aziendali e creare dashboard senza scrivere codice.',
    aws: 'Storage in cloud e pipeline di dati (S3, Redshift, Glue) per i dati finanziari.',
    python: 'Script per pulizia dei dati, automazioni e report.',
    github: 'Per versionare il codice e rivedere le modifiche insieme agli sviluppatori.',
    cloudflare: 'Per ospitare i siti web e mantenerli veloci e sicuri.',
    supabase: 'Database e backend pronti all’uso, per costruire archivi e app basate sui dati.',
    shopify: 'Per gestire shop online: prodotti, inventario e checkout.',
    wordpress: 'Per creare e gestire siti web ricchi di contenuti.',
    stripe: 'Per incassare pagamenti online e abbonamenti in sicurezza.',
    brevo: 'Per inviare campagne email e messaggi automatici ai clienti.',
    momoyoga: 'Per gestire lezioni e prenotazioni di centri yoga e benessere.',
    claude: 'Un assistente AI per scrittura, analisi, ricerca e codice.',
    chatgpt: 'Un assistente AI per brainstorming, bozze e risposte rapide.',
    gemini: 'L’assistente AI di Google, per la ricerca e gli strumenti Google.',
    canva: 'Per creare in fretta grafiche curate, presentazioni e contenuti social.',
    slack: 'La chat del team, per decisioni rapide e coordinamento quotidiano.',
    atlassian: 'Jira, Confluence e gli altri strumenti per pianificazione e documentazione.',
    sql: 'Per fare domande precise ai database e ottenere i numeri che mi servono.',
    whimsical: 'Per abbozzare rapidamente flowchart e wireframe.',
    instagram: 'Per raggiungere i clienti e leggere gli insight sul pubblico.',
    whatsapp: 'Per parlare con i clienti in modo diretto, via chat.',
    facebook: 'Per raggiungere la community e fare advertising.',
    metabusiness: 'Per gestire pagine, post e inserzioni di Facebook e Instagram da un unico posto.',
    oculus: 'Per provare esperienze immersive in realtà virtuale.',
    drift: 'Una chat per il sito che dialoga con i visitatori e qualifica i lead.',
    procreate: 'Per schizzi e illustrazioni su iPad.'
  };
  (window.TOOLS || []).concat(window.TOOLS_EXTRA || []).forEach(function (t) {
    if (D[t.file]) t.desc = D[t.file];
  });
})();
