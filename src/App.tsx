import { useState, useRef, useEffect } from "react";

// ── Types ────────────────────────────────────────────────────────
type ScenarioLine = { speaker: string; en: string; tr: string };

type Phrase = {
  en: string;
  pt: string;
  es: string;
  pt_tip: string;
  es_tip: string;
  scenario: Record<string, ScenarioLine[]>;
};

type LangEntry = {
  label: string;
  flag: string;
  accent: string;
  soft: string;
  border: string;
  code: string;
  tip: "pt_tip" | "es_tip";
  tr: (p: Phrase) => string;
};

type Message = { role: "user" | "assistant"; content: string };

// ── Data ─────────────────────────────────────────────────────────
const PHRASES: Record<string, Phrase[]> = {
  "Greetings": [
    { en: "Hello", pt: "Olá", es: "Hola", pt_tip: "Say 'oh-LAH' — the accent lifts at the end.", es_tip: "Say 'OH-lah' — very open vowel.", scenario: { pt: [{ speaker: "You", en: "Hello, how are you?", tr: "Olá, como está?" }, { speaker: "Local", en: "I'm well, thank you!", tr: "Estou bem, obrigado!" }, { speaker: "You", en: "Nice to meet you.", tr: "Prazer em conhecê-lo." }], es: [{ speaker: "You", en: "Hello, how are you?", tr: "Hola, ¿cómo estás?" }, { speaker: "Local", en: "I'm well, thank you!", tr: "¡Estoy bien, gracias!" }] } },
    { en: "Good morning", pt: "Bom dia", es: "Buenos días", pt_tip: "'Bom' sounds like 'bong' without the g. 'Dia' is 'DEE-ah' in Portugal.", es_tip: "'BWEH-nos DEE-as' — roll gently into días.", scenario: { pt: [{ speaker: "You", en: "Good morning! How are you?", tr: "Bom dia! Como está?" }, { speaker: "Local", en: "Very well, thanks!", tr: "Muito bem, obrigado!" }], es: [{ speaker: "You", en: "Good morning!", tr: "¡Buenos días!" }, { speaker: "Local", en: "Good morning! Very well.", tr: "¡Buenos días! Muy bien." }] } },
    { en: "Good evening / Good night", pt: "Boa noite", es: "Buenas noches", pt_tip: "'Noite' = 'NOY-tch'. Used for both 'good evening' and 'good night' in Portuguese.", es_tip: "'NO-chess' — used only for evening/night, not morning.", scenario: { pt: [{ speaker: "You", en: "Good evening, is this seat taken?", tr: "Boa noite, este lugar está ocupado?" }, { speaker: "Local", en: "No, please sit.", tr: "Não, por favor, sente-se." }], es: [{ speaker: "You", en: "Good evening, is this seat taken?", tr: "Buenas noches, ¿está ocupado este asiento?" }, { speaker: "Local", en: "No, please sit.", tr: "No, por favor, siéntese." }] } },
    { en: "What is your name?", pt: "Como se chama?", es: "¿Cómo te llamas?", pt_tip: "Literally 'How do you call yourself?' Same structure as Spanish but different verb: chamar vs llamar.", es_tip: "'Llamas' has the double-L = Y sound: 'YA-mas'.", scenario: { pt: [{ speaker: "You", en: "What is your name?", tr: "Como se chama?" }, { speaker: "Local", en: "My name is Ana. And yours?", tr: "Chamo-me Ana. E o seu?" }, { speaker: "You", en: "My name is Kris. Nice to meet you.", tr: "Chamo-me Kris. Prazer." }], es: [{ speaker: "You", en: "What is your name?", tr: "¿Cómo te llamas?" }, { speaker: "Local", en: "My name is Ana. And yours?", tr: "Me llamo Ana. ¿Y el tuyo?" }, { speaker: "You", en: "My name is Kris.", tr: "Me llamo Kris. Encantado." }] } },
    { en: "Please", pt: "Por favor", es: "Por favor", pt_tip: "Identical! But in Portugal a polite tone often replaces it — don't overuse it or it can sound stiff.", es_tip: "Same as Portuguese. You already know this one.", scenario: { pt: [{ speaker: "You", en: "Please, can you help me?", tr: "Por favor, pode ajudar-me?" }, { speaker: "Local", en: "Of course! What do you need?", tr: "Claro! O que precisa?" }], es: [{ speaker: "You", en: "Please, can you help me?", tr: "Por favor, ¿me puede ayudar?" }, { speaker: "Local", en: "Of course!", tr: "¡Claro!" }] } },
    { en: "Thank you", pt: "Obrigado / Obrigada", es: "Gracias", pt_tip: "⚠️ Match the gender to YOURSELF, not the thing. Men say obrigado, women say obrigada.", es_tip: "'GRA-see-as' — the 'ci' is soft like an 's'.", scenario: { pt: [{ speaker: "You", en: "Thank you very much!", tr: "Muito obrigado!" }, { speaker: "Local", en: "You're welcome!", tr: "De nada!" }], es: [{ speaker: "You", en: "Thank you very much!", tr: "¡Muchas gracias!" }, { speaker: "Local", en: "You're welcome!", tr: "¡De nada!" }] } },
    { en: "Excuse me / Sorry", pt: "Com licença / Desculpe", es: "Perdón / Disculpe", pt_tip: "'Com licença' to get past someone. 'Desculpe' to apologize.", es_tip: "'Perdón' is casual, 'disculpe' is more formal.", scenario: { pt: [{ speaker: "You", en: "Excuse me, do you speak English?", tr: "Com licença, fala inglês?" }, { speaker: "Local", en: "A little. How can I help?", tr: "Um pouco. Como posso ajudar?" }], es: [{ speaker: "You", en: "Excuse me, do you speak English?", tr: "Disculpe, ¿habla inglés?" }, { speaker: "Local", en: "A little.", tr: "Un poco." }] } },
    { en: "I don't understand", pt: "Não entendo", es: "No entiendo", pt_tip: "Very close to Spanish! 'Não' sounds like 'nowng' — nasal at the end.", es_tip: "You likely know this already.", scenario: { pt: [{ speaker: "You", en: "Sorry, I don't understand.", tr: "Desculpe, não entendo." }, { speaker: "Local", en: "No problem, I'll speak more slowly.", tr: "Não há problema, vou falar mais devagar." }], es: [{ speaker: "You", en: "Sorry, I don't understand.", tr: "Lo siento, no entiendo." }, { speaker: "Local", en: "No problem.", tr: "No hay problema." }] } },
  ],
  "Food & Dining": [
    { en: "A table for two, please", pt: "Uma mesa para dois, por favor", es: "Una mesa para dos, por favor", pt_tip: "Almost identical to Spanish. 'Mesa' is the same word!", es_tip: "Straightforward. You've got this.", scenario: { pt: [{ speaker: "You", en: "A table for two, please.", tr: "Uma mesa para dois, por favor." }, { speaker: "Waiter", en: "Of course, follow me.", tr: "Claro, siga-me." }], es: [{ speaker: "You", en: "A table for two, please.", tr: "Una mesa para dos, por favor." }, { speaker: "Waiter", en: "Of course, follow me.", tr: "Claro, síganme." }] } },
    { en: "The menu, please", pt: "A ementa, por favor", es: "La carta, por favor", pt_tip: "⚠️ 'Ementa' in Portugal, 'cardápio' in Brazil. Don't just say 'menu' — sounds unnatural.", es_tip: "'La carta' is most common. 'El menú' also works.", scenario: { pt: [{ speaker: "You", en: "Could I see the menu?", tr: "Posso ver a ementa, por favor?" }, { speaker: "Waiter", en: "Here you are. Today's special is fish.", tr: "Aqui está. O prato do dia é peixe." }], es: [{ speaker: "You", en: "Could I see the menu?", tr: "¿Podría ver la carta, por favor?" }, { speaker: "Waiter", en: "Here you are.", tr: "Aquí tiene." }] } },
    { en: "I would like to order", pt: "Gostaria de pedir", es: "Quisiera pedir", pt_tip: "'Gostaria' = I would like — very polite. You can also say 'Queria' which is simpler and common.", es_tip: "'Quisiera' is the conditional of querer — polite and natural.", scenario: { pt: [{ speaker: "You", en: "I'd like the grilled chicken.", tr: "Gostaria do frango grelhado." }, { speaker: "Waiter", en: "Excellent choice. Anything to drink?", tr: "Ótima escolha. Algo para beber?" }, { speaker: "You", en: "Just water, please.", tr: "Só água, por favor." }], es: [{ speaker: "You", en: "I'd like the grilled chicken.", tr: "Quisiera el pollo a la parrilla." }, { speaker: "Waiter", en: "Excellent. Anything to drink?", tr: "Excelente. ¿Algo para beber?" }] } },
    { en: "The bill, please", pt: "A conta, por favor", es: "La cuenta, por favor", pt_tip: "'Conta' and 'cuenta' — same root. Easy to remember.", es_tip: "Very standard everywhere.", scenario: { pt: [{ speaker: "You", en: "The bill please.", tr: "A conta por favor." }, { speaker: "Waiter", en: "Did you enjoy your meal?", tr: "Gostou da refeição?" }, { speaker: "You", en: "It was delicious!", tr: "Estava delicioso!" }], es: [{ speaker: "You", en: "The bill please.", tr: "La cuenta por favor." }, { speaker: "Waiter", en: "Did you enjoy it?", tr: "¿Le gustó la comida?" }, { speaker: "You", en: "Delicious!", tr: "¡Estaba delicioso!" }] } },
    { en: "Do you have vegetarian options?", pt: "Tem opções vegetarianas?", es: "¿Tienen opciones vegetarianas?", pt_tip: "'Vegetariana' is the same word! 'Tem' = do you have (from ter).", es_tip: "Same cognate. Easy.", scenario: { pt: [{ speaker: "You", en: "Do you have vegetarian options?", tr: "Tem opções vegetarianas?" }, { speaker: "Waiter", en: "Yes, we have a salad and pasta.", tr: "Sim, temos uma salada e um prato de massa." }], es: [{ speaker: "You", en: "Do you have vegetarian options?", tr: "¿Tienen opciones vegetarianas?" }, { speaker: "Waiter", en: "Yes, salad and pasta.", tr: "Sí, ensalada y pasta." }] } },
    { en: "It was delicious", pt: "Estava delicioso", es: "Estaba delicioso", pt_tip: "'Estava' = was (imperfect of estar). Nearly identical to Spanish 'estaba'.", es_tip: "'Estaba' — imperfect of estar. Same structure as Portuguese.", scenario: { pt: [{ speaker: "You", en: "Everything was delicious, thank you.", tr: "Estava tudo delicioso, obrigado." }, { speaker: "Waiter", en: "Thank you, please come again!", tr: "Obrigado, volte sempre!" }], es: [{ speaker: "You", en: "Everything was delicious.", tr: "Todo estaba delicioso." }, { speaker: "Waiter", en: "Thank you!", tr: "¡Gracias!" }] } },
  ],
  "Travel & Transport": [
    { en: "Where is the airport?", pt: "Onde fica o aeroporto?", es: "¿Dónde está el aeropuerto?", pt_tip: "⚠️ 'Fica' (from ficar) is used for locations in Portuguese, not 'está'. Easy mistake coming from Spanish.", es_tip: "'Aeropuerto' — think 'air port'. Easy cognate.", scenario: { pt: [{ speaker: "You", en: "Where is the airport?", tr: "Onde fica o aeroporto?" }, { speaker: "Local", en: "About 20 minutes by taxi.", tr: "Fica a cerca de 20 minutos de táxi." }], es: [{ speaker: "You", en: "Where is the airport?", tr: "¿Dónde está el aeropuerto?" }, { speaker: "Local", en: "About 20 minutes by taxi.", tr: "Está a unos 20 minutos en taxi." }] } },
    { en: "A ticket to..., please", pt: "Um bilhete para..., por favor", es: "Un billete a..., por favor", pt_tip: "'Bilhete' in Portugal. In Brazil say 'passagem'. In Porto, always bilhete.", es_tip: "'Billete' — same root as Portuguese bilhete.", scenario: { pt: [{ speaker: "You", en: "One ticket to Porto, please.", tr: "Um bilhete para o Porto, por favor." }, { speaker: "Agent", en: "One way or return?", tr: "Só de ida ou ida e volta?" }, { speaker: "You", en: "Return, please.", tr: "Ida e volta, por favor." }], es: [{ speaker: "You", en: "One ticket to Madrid, please.", tr: "Un billete a Madrid, por favor." }, { speaker: "Agent", en: "One way or return?", tr: "¿Solo ida o ida y vuelta?" }, { speaker: "You", en: "Return.", tr: "Ida y vuelta." }] } },
    { en: "What time does it leave?", pt: "A que horas parte?", es: "¿A qué hora sale?", pt_tip: "'Parte' from partir = departs. 'Horas' is plural here.", es_tip: "'Sale' from salir = to leave/depart.", scenario: { pt: [{ speaker: "You", en: "What time does the train leave?", tr: "A que horas parte o comboio?" }, { speaker: "Agent", en: "It leaves at 10:30.", tr: "Parte às 10h30." }], es: [{ speaker: "You", en: "What time does the train leave?", tr: "¿A qué hora sale el tren?" }, { speaker: "Agent", en: "It leaves at 10:30.", tr: "Sale a las 10:30." }] } },
    { en: "I need a taxi", pt: "Preciso de um táxi", es: "Necesito un taxi", pt_tip: "⚠️ Always say 'preciso DE' in Portuguese. Don't drop the 'de' like you might in Spanish.", es_tip: "'Necesito' = I need. No preposition needed.", scenario: { pt: [{ speaker: "You", en: "I need a taxi to the hotel.", tr: "Preciso de um táxi para o hotel." }, { speaker: "Concierge", en: "I'll call one right away.", tr: "Vou chamar um agora mesmo." }], es: [{ speaker: "You", en: "I need a taxi to the hotel.", tr: "Necesito un taxi al hotel." }, { speaker: "Concierge", en: "Right away.", tr: "Ahora mismo." }] } },
    { en: "How much is the fare?", pt: "Quanto custa a viagem?", es: "¿Cuánto cuesta el trayecto?", pt_tip: "'Custa' = costs. 'Viagem' = trip/journey.", es_tip: "'Trayecto' = route/journey. 'Cuesta' from costar.", scenario: { pt: [{ speaker: "You", en: "How much to the city center?", tr: "Quanto custa ao centro da cidade?" }, { speaker: "Driver", en: "About 15 euros.", tr: "Cerca de 15 euros." }], es: [{ speaker: "You", en: "How much to the city center?", tr: "¿Cuánto cuesta al centro?" }, { speaker: "Driver", en: "About 15 euros.", tr: "Unos 15 euros." }] } },
  ],
  "Shopping": [
    { en: "How much does this cost?", pt: "Quanto custa isto?", es: "¿Cuánto cuesta esto?", pt_tip: "'Custa' vs 'cuesta' — very similar. 'Isto' = this (European Portuguese).", es_tip: "'Cuesta' from costar. 'Esto' = this.", scenario: { pt: [{ speaker: "You", en: "How much does this cost?", tr: "Quanto custa isto?" }, { speaker: "Seller", en: "That's 25 euros.", tr: "São 25 euros." }, { speaker: "You", en: "Can you do a better price?", tr: "Pode fazer um preço melhor?" }], es: [{ speaker: "You", en: "How much does this cost?", tr: "¿Cuánto cuesta esto?" }, { speaker: "Seller", en: "25 euros.", tr: "Son 25 euros." }] } },
    { en: "Do you have this in another size?", pt: "Tem isto noutro tamanho?", es: "¿Tiene esto en otra talla?", pt_tip: "⚠️ 'Tamanho' in Portuguese vs 'talla' in Spanish — different words entirely.", es_tip: "'Talla' specifically for clothing size.", scenario: { pt: [{ speaker: "You", en: "Do you have a larger size?", tr: "Tem num tamanho maior?" }, { speaker: "Staff", en: "Let me check.", tr: "Vou verificar." }], es: [{ speaker: "You", en: "Do you have a larger size?", tr: "¿Tiene una talla más grande?" }, { speaker: "Staff", en: "Let me check in the back.", tr: "Déjeme revisar en el almacén." }] } },
    { en: "I'm just browsing", pt: "Estou só a ver", es: "Solo estoy mirando", pt_tip: "Literally 'I'm just looking'. Very natural in Portugal.", es_tip: "'Mirando' = looking. Common and relaxed.", scenario: { pt: [{ speaker: "Staff", en: "Can I help you?", tr: "Posso ajudá-lo?" }, { speaker: "You", en: "No thanks, just browsing.", tr: "Não, obrigado, estou só a ver." }], es: [{ speaker: "Staff", en: "Can I help you?", tr: "¿Le puedo ayudar?" }, { speaker: "You", en: "No thanks, just looking.", tr: "No, gracias, solo estoy mirando." }] } },
    { en: "I'll take it", pt: "Fico com isto", es: "Me lo llevo", pt_tip: "Literally 'I stay with this'. Very natural and common.", es_tip: "Literally 'I take it with me'. Natural for native speakers.", scenario: { pt: [{ speaker: "You", en: "It's perfect. I'll take it.", tr: "É perfeito. Fico com isto." }, { speaker: "Staff", en: "Cash or card?", tr: "Dinheiro ou cartão?" }, { speaker: "You", en: "Card, please.", tr: "Cartão, por favor." }], es: [{ speaker: "You", en: "Perfect. I'll take it.", tr: "Perfecto. Me lo llevo." }, { speaker: "Staff", en: "Cash or card?", tr: "¿Efectivo o tarjeta?" }] } },
  ],
  "Health & Emergencies": [
    { en: "I need a doctor", pt: "Preciso de um médico", es: "Necesito un médico", pt_tip: "Remember 'preciso DE'. 'Médico' is the same word!", es_tip: "'Médico' — easy cognate. Direct.", scenario: { pt: [{ speaker: "You", en: "Help! I need a doctor!", tr: "Ajuda! Preciso de um médico!" }, { speaker: "Bystander", en: "I'll call an ambulance.", tr: "Vou chamar uma ambulância." }], es: [{ speaker: "You", en: "Help! I need a doctor!", tr: "¡Ayuda! ¡Necesito un médico!" }, { speaker: "Bystander", en: "I'll call an ambulance.", tr: "Llamaré una ambulancia." }] } },
    { en: "Call an ambulance", pt: "Chame uma ambulância", es: "Llame a una ambulancia", pt_tip: "'Chame' = call (command form). 'Ambulância' — same word.", es_tip: "'Llame' = call (formal command).", scenario: { pt: [{ speaker: "You", en: "Please call an ambulance!", tr: "Por favor, chame uma ambulância!" }, { speaker: "Staff", en: "Help is on the way.", tr: "A ajuda está a caminho." }], es: [{ speaker: "You", en: "Please call an ambulance!", tr: "¡Por favor, llame a una ambulancia!" }, { speaker: "Staff", en: "Help is on the way.", tr: "La ayuda está en camino." }] } },
    { en: "Where is the pharmacy?", pt: "Onde fica a farmácia?", es: "¿Dónde está la farmacia?", pt_tip: "'Farmácia' — same word. Use 'fica' not 'está' for locations.", es_tip: "'Farmacia' — easy cognate.", scenario: { pt: [{ speaker: "You", en: "Where is the nearest pharmacy?", tr: "Onde fica a farmácia mais próxima?" }, { speaker: "Local", en: "Two blocks ahead, on the left.", tr: "Dois quarteirões em frente, à esquerda." }], es: [{ speaker: "You", en: "Where is the nearest pharmacy?", tr: "¿Dónde está la farmacia más cercana?" }, { speaker: "Local", en: "Two blocks, on the left.", tr: "Dos cuadras, a la izquierda." }] } },
    { en: "I don't feel well", pt: "Não me sinto bem", es: "No me siento bien", pt_tip: "Very parallel to Spanish! 'Sinto' from sentir — almost the same sentence.", es_tip: "'Siento' from sentir — same verb as Portuguese.", scenario: { pt: [{ speaker: "You", en: "I don't feel well. I have a headache.", tr: "Não me sinto bem. Tenho dor de cabeça." }, { speaker: "Staff", en: "Let me get you water and medicine.", tr: "Deixe-me trazer água e medicamento." }], es: [{ speaker: "You", en: "I don't feel well. Headache.", tr: "No me siento bien. Dolor de cabeza." }, { speaker: "Staff", en: "I'll get you water.", tr: "Le traeré agua." }] } },
    { en: "I'm allergic to...", pt: "Sou alérgico/a a...", es: "Soy alérgico/a a...", pt_tip: "'Sou' = I am (permanent state). Same root as 'soy'. 'Alérgico' — identical word.", es_tip: "'Soy alérgico' — you know this structure from ser.", scenario: { pt: [{ speaker: "You", en: "I'm allergic to penicillin.", tr: "Sou alérgico à penicilina." }, { speaker: "Doctor", en: "We'll use a different antibiotic.", tr: "Usaremos um antibiótico diferente." }], es: [{ speaker: "You", en: "I'm allergic to penicillin.", tr: "Soy alérgico a la penicilina." }, { speaker: "Doctor", en: "We'll use a different antibiotic.", tr: "Usaremos un antibiótico diferente." }] } },
  ],
  "Directions": [
    { en: "Where is...?", pt: "Onde fica...?", es: "¿Dónde está...?", pt_tip: "⚠️ Key habit to build: use 'fica' not 'está' for places in Portuguese. This will trip you up early.", es_tip: "'Está' for location. You know this from ser vs estar.", scenario: { pt: [{ speaker: "You", en: "Where is the train station?", tr: "Onde fica a estação de comboios?" }, { speaker: "Local", en: "Turn right at the traffic lights.", tr: "Vire à direita nos semáforos." }], es: [{ speaker: "You", en: "Where is the train station?", tr: "¿Dónde está la estación de tren?" }, { speaker: "Local", en: "Turn right at the lights.", tr: "Gire a la derecha en el semáforo." }] } },
    { en: "Turn left / Turn right", pt: "Vire à esquerda / à direita", es: "Gire a la izquierda / derecha", pt_tip: "'Esquerda' and 'direita' — no Spanish shortcut here. Worth drilling these two.", es_tip: "'Izquierda' and 'derecha' — memorize as a pair.", scenario: { pt: [{ speaker: "Local", en: "Turn left, then right at the corner.", tr: "Vire à esquerda, depois à direita na esquina." }, { speaker: "You", en: "Left then right. Thank you!", tr: "À esquerda depois à direita. Obrigado!" }], es: [{ speaker: "Local", en: "Left at the corner, then right.", tr: "A la izquierda en la esquina, luego a la derecha." }, { speaker: "You", en: "Got it, thank you!", tr: "¡Entendido, gracias!" }] } },
    { en: "Is it far?", pt: "É longe?", es: "¿Está lejos?", pt_tip: "'Longe' = far. Simple two-word question. Very useful.", es_tip: "'Lejos' = far. Uses 'está' for distance.", scenario: { pt: [{ speaker: "You", en: "Is it far from here?", tr: "É longe daqui?" }, { speaker: "Local", en: "No, 5 minutes on foot.", tr: "Não, 5 minutos a pé." }], es: [{ speaker: "You", en: "Is it far from here?", tr: "¿Está lejos de aquí?" }, { speaker: "Local", en: "No, 5 minutes on foot.", tr: "No, 5 minutos a pie." }] } },
    { en: "I'm lost", pt: "Estou perdido/a", es: "Estoy perdido/a", pt_tip: "Very close to Spanish. 'Estou' = Estoy. 'Perdido' = same word!", es_tip: "One of the most useful phrases you'll ever use. Direct equivalent.", scenario: { pt: [{ speaker: "You", en: "Excuse me, I'm lost. Can you help?", tr: "Com licença, estou perdido. Pode ajudar-me?" }, { speaker: "Local", en: "Of course! Where are you going?", tr: "Claro! Onde quer ir?" }, { speaker: "You", en: "I'm looking for the riverside.", tr: "Estou à procura da margem do rio." }], es: [{ speaker: "You", en: "Excuse me, I'm lost.", tr: "Disculpe, estoy perdido." }, { speaker: "Local", en: "Where are you trying to go?", tr: "¿Adónde quiere ir?" }] } },
    { en: "Straight ahead", pt: "Em frente / Sempre em frente", es: "Todo recto / Derecho", pt_tip: "'Sempre em frente' = keep going straight. Very common direction in Portugal.", es_tip: "'Todo recto' in Spain, 'derecho' in Latin America.", scenario: { pt: [{ speaker: "Local", en: "Go straight for two blocks.", tr: "Siga sempre em frente por dois quarteirões." }, { speaker: "You", en: "Straight, two blocks. Thank you!", tr: "Em frente, dois quarteirões. Obrigado!" }], es: [{ speaker: "Local", en: "Go straight two blocks.", tr: "Vaya todo recto dos manzanas." }, { speaker: "You", en: "Got it, thank you!", tr: "¡Entendido, gracias!" }] } },
  ],
};

const CATEGORIES = Object.keys(PHRASES);
const CAT_ICONS: Record<string, string> = { "Greetings": "👋", "Food & Dining": "🍽️", "Travel & Transport": "✈️", "Shopping": "🛍️", "Health & Emergencies": "🏥", "Directions": "🗺️" };

const LANG: Record<string, LangEntry> = {
  pt: { label: "Portuguese", flag: "🇵🇹", accent: "#34d399", soft: "rgba(52,211,153,0.12)", border: "rgba(52,211,153,0.2)", code: "pt-PT", tip: "pt_tip", tr: (p: Phrase) => p.pt },
  es: { label: "Spanish", flag: "🇪🇸", accent: "#f59e0b", soft: "rgba(245,158,11,0.12)", border: "rgba(245,158,11,0.2)", code: "es-ES", tip: "es_tip", tr: (p: Phrase) => p.es },
};

// ── Scenario Modal ──────────────────────────────────────────────
function ScenarioModal({ phrase, lang, onClose }: { phrase: Phrase; lang: string; onClose: () => void }) {
  const L = LANG[lang];
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.85)", zIndex:300, display:"flex", alignItems:"center", justifyContent:"center", padding:"1rem" }}>
      <div onClick={e=>e.stopPropagation()} style={{ background:"#0d0d18", border:`1px solid ${L.border}`, borderRadius:"1rem", width:"100%", maxWidth:"480px", maxHeight:"85vh", overflowY:"auto", padding:"1.5rem" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"1.25rem" }}>
          <div>
            <div style={{ fontSize:"0.6rem", letterSpacing:"0.14em", textTransform:"uppercase", color:L.accent, marginBottom:"0.3rem" }}>{L.flag} {L.label} · Scene</div>
            <div style={{ fontSize:"1rem", color:"#e8e8f4", fontFamily:"'Cormorant Garamond', serif" }}>{phrase.en}</div>
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none", color:"#444466", fontSize:"1.4rem", cursor:"pointer", lineHeight:1 }}>×</button>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:"0.65rem" }}>
          {phrase.scenario[lang].map((line: ScenarioLine, i: number) => (
            <div key={i} style={{ borderRadius:"0.6rem", padding:"0.8rem 1rem", background: line.speaker==="You" ? L.soft : "rgba(255,255,255,0.03)", borderLeft:`3px solid ${line.speaker==="You" ? L.accent : "#222235"}` }}>
              <div style={{ fontSize:"0.58rem", letterSpacing:"0.12em", textTransform:"uppercase", color: line.speaker==="You" ? L.accent : "#444466", marginBottom:"0.35rem" }}>{line.speaker}</div>
              <div style={{ fontSize:"0.75rem", color:"#555577", marginBottom:"0.3rem" }}>{line.en}</div>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:"0.5rem" }}>
                <div style={{ fontSize:"0.95rem", color:"#e4e4f4", fontWeight:500 }}>{line.tr}</div>
                <SpeakBtn text={line.tr} langCode={L.code} accent={L.accent} soft={L.soft} border={L.border} />
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop:"1rem", padding:"0.7rem 0.9rem", background:"rgba(255,255,255,0.03)", borderRadius:"0.5rem", fontSize:"0.72rem", color:"#555577", lineHeight:1.55 }}>
          💡 {phrase[L.tip]}
        </div>
      </div>
    </div>
  );
}

// ── Pronunciation Modal ─────────────────────────────────────────
function PronounceModal({ phrase, lang, onClose }: { phrase: Phrase; lang: string; onClose: () => void }) {
  const L = LANG[lang];
  const target = L.tr(phrase);
  const [stage, setStage] = useState("idle");
  const [heard, setHeard] = useState("");
  const [feedback, setFeedback] = useState("");
  const recRef = useRef<any>(null);

  const start = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setStage("error"); setFeedback("Speech recognition requires Chrome or Edge."); return; }
    const r = new SR(); r.lang = L.code; r.maxAlternatives = 1;
    r.onstart = () => setStage("listening");
    r.onresult = async (e: any) => {
      const said = e.results[0][0].transcript;
      setHeard(said); setStage("thinking");
      try {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method:"POST", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:300,
            system:`You are a ${L.label} pronunciation coach. User speaks English with some Spanish background. Be warm, brief, specific. 2-3 sentences max.`,
            messages:[{ role:"user", content:`Target: "${target}"\nThey said: "${said}"\nGive short encouraging feedback on how close they were. Flag one specific thing to improve if needed.` }]
          })
        });
        const d = await res.json();
        setFeedback(d.content?.[0]?.text || "Good attempt — keep going!");
      } catch { setFeedback("Couldn't assess right now, but keep practicing!"); }
      setStage("done");
    };
    r.onerror = () => { setStage("error"); setFeedback("Mic error — check your browser permissions."); };
    recRef.current = r; r.start();
  };

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.85)", zIndex:300, display:"flex", alignItems:"center", justifyContent:"center", padding:"1rem" }}>
      <div onClick={e=>e.stopPropagation()} style={{ background:"#0d0d18", border:`1px solid ${L.border}`, borderRadius:"1rem", width:"100%", maxWidth:"400px", padding:"2rem", textAlign:"center", position:"relative" }}>
        <button onClick={onClose} style={{ position:"absolute", top:"1rem", right:"1rem", background:"none", border:"none", color:"#333355", fontSize:"1.3rem", cursor:"pointer" }}>×</button>
        <div style={{ fontSize:"0.6rem", letterSpacing:"0.14em", textTransform:"uppercase", color:L.accent, marginBottom:"0.4rem" }}>{L.flag} Pronunciation</div>
        <div style={{ fontSize:"0.75rem", color:"#444466", marginBottom:"0.35rem" }}>{phrase.en}</div>
        <div style={{ fontSize:"1.8rem", color:"#e8e8f4", fontFamily:"'Cormorant Garamond', serif", fontWeight:600, marginBottom:"0.3rem" }}>{target}</div>
        <div style={{ fontSize:"0.7rem", color:"#444466", fontStyle:"italic", marginBottom:"1.5rem", lineHeight:1.45 }}>{phrase[L.tip]}</div>

        {stage === "idle" && (
          <button onClick={start} style={{ background:L.soft, border:`1px solid ${L.border}`, borderRadius:"2rem", color:L.accent, padding:"0.75rem 2rem", fontSize:"0.9rem", cursor:"pointer", width:"100%", fontFamily:"inherit" }}>🎙 Tap to Speak</button>
        )}
        {stage === "listening" && (
          <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:"0.85rem" }}>
            <div style={{ width:"56px", height:"56px", borderRadius:"50%", background:L.soft, border:`2px solid ${L.accent}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.4rem", animation:"breathe 1.2s ease-in-out infinite" }}>🎙</div>
            <div style={{ color:L.accent, fontSize:"0.82rem" }}>Listening…</div>
            <button onClick={() => recRef.current?.stop()} style={{ background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.25)", borderRadius:"1rem", color:"#f87171", padding:"0.4rem 1.25rem", fontSize:"0.75rem", cursor:"pointer" }}>Stop</button>
          </div>
        )}
        {stage === "thinking" && <div style={{ color:"#444466", fontSize:"0.82rem" }}>Assessing…</div>}
        {(stage === "done" || stage === "error") && (
          <div>
            {heard && <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:"0.5rem", padding:"0.55rem 0.8rem", fontSize:"0.78rem", color:"#666688", marginBottom:"0.75rem" }}>You said: <em style={{ color:"#9999bb" }}>"{heard}"</em></div>}
            <div style={{ background:L.soft, borderRadius:"0.5rem", padding:"0.75rem 0.9rem", fontSize:"0.8rem", color:"#e4e4f4", lineHeight:1.55, marginBottom:"1rem", textAlign:"left" }}>{feedback}</div>
            <div style={{ display:"flex", gap:"0.5rem", justifyContent:"center" }}>
              <button onClick={() => { setStage("idle"); setHeard(""); setFeedback(""); }} style={{ background:"rgba(255,255,255,0.05)", border:"1px solid #222235", borderRadius:"1rem", color:"#666688", padding:"0.45rem 1.2rem", fontSize:"0.75rem", cursor:"pointer" }}>Try Again</button>
              <button onClick={onClose} style={{ background:"rgba(255,255,255,0.05)", border:"1px solid #222235", borderRadius:"1rem", color:"#666688", padding:"0.45rem 1.2rem", fontSize:"0.75rem", cursor:"pointer" }}>Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SpeakBtn({ text, langCode, accent, soft, border }: { text: string; langCode: string; accent: string; soft: string; border: string }) {
  const [playing, setPlaying] = useState(false);
  const handle = () => {
    if (!window.speechSynthesis) return;
    setPlaying(true);
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = langCode; utt.rate = 0.88;
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find(v => v.lang.startsWith(langCode.split("-")[0]));
    if (match) utt.voice = match;
    utt.onend = () => setPlaying(false);
    utt.onerror = () => setPlaying(false);
    window.speechSynthesis.speak(utt);
  };
  return (
    <button onClick={handle} title="Listen" style={{ background: playing ? soft : "rgba(255,255,255,0.04)", border:`1px solid ${playing ? border : "#1a1a28"}`, borderRadius:"0.4rem", color: playing ? accent : "#33334d", fontSize:"0.82rem", padding:"0.25rem 0.55rem", cursor:"pointer", lineHeight:1, transition:"all 0.15s" }}>
      {playing ? "🔊" : "🔈"}
    </button>
  );
}

// ── Phrase Card (fully vertical) ────────────────────────────────
function PhraseCard({ phrase, lang, onScenario, onPronounce }: { phrase: Phrase; lang: string; onScenario: (p: Phrase) => void; onPronounce: (p: Phrase) => void }) {
  const L = LANG[lang];
  const [open, setOpen] = useState(false);
  const translation = L.tr(phrase);
  return (
    <div style={{ borderBottom:"1px solid #13131f", padding:"1.1rem 0" }}>
      {/* English */}
      <div style={{ fontSize:"0.58rem", letterSpacing:"0.13em", textTransform:"uppercase", color:"#33334d", marginBottom:"0.25rem" }}>🇺🇸 English</div>
      <div style={{ fontSize:"1rem", color:"#b0b0cc", marginBottom:"0.9rem" }}>{phrase.en}</div>

      {/* Translation + listen */}
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:"0.5rem", marginBottom:"0.6rem" }}>
        <div style={{ flex:1 }}>
          <div style={{ fontSize:"0.58rem", letterSpacing:"0.13em", textTransform:"uppercase", color:L.accent, marginBottom:"0.25rem", opacity:0.85 }}>{L.flag} {L.label}</div>
          <div style={{ fontSize:"1.25rem", color:"#f0f0ff", fontFamily:"'Cormorant Garamond', serif", fontWeight:600, lineHeight:1.3 }}>{translation}</div>
        </div>
        <SpeakBtn text={translation} langCode={L.code} accent={L.accent} soft={L.soft} border={L.border} />
      </div>

      {/* Tip toggle */}
      <button onClick={() => setOpen(o => !o)} style={{ background:"none", border:"none", color:"#33334d", fontSize:"0.7rem", cursor:"pointer", padding:0, fontFamily:"inherit", display:"flex", alignItems:"center", gap:"0.3rem", marginBottom: open ? "0.55rem" : 0 }}>
        <span style={{ transition:"transform 0.2s", display:"inline-block", transform: open ? "rotate(90deg)" : "none" }}>▸</span> {open ? "Hide tip" : "Show tip"}
      </button>
      {open && (
        <div style={{ fontSize:"0.75rem", color:"#555577", lineHeight:1.55, marginBottom:"0.65rem", paddingLeft:"0.85rem", borderLeft:`2px solid ${L.border}` }}>{phrase[L.tip]}</div>
      )}

      {/* Actions */}
      <div style={{ display:"flex", gap:"0.5rem", marginTop:"0.5rem" }}>
        <button onClick={() => onScenario(phrase)} style={{ background:L.soft, border:`1px solid ${L.border}`, borderRadius:"0.4rem", color:L.accent, fontSize:"0.68rem", padding:"0.3rem 0.75rem", cursor:"pointer", fontFamily:"inherit" }}>▸ Scene</button>
        <button onClick={() => onPronounce(phrase)} style={{ background:"rgba(139,92,246,0.1)", border:"1px solid rgba(139,92,246,0.22)", borderRadius:"0.4rem", color:"#a78bfa", fontSize:"0.68rem", padding:"0.3rem 0.75rem", cursor:"pointer", fontFamily:"inherit" }}>🎙 Pronounce</button>
      </div>
    </div>
  );
}

// ── Main App ────────────────────────────────────────────────────
export default function Lingua() {
  const [lang, setLang] = useState("pt");
  const [cat, setCat] = useState(CATEGORIES[0]);
  const [tab, setTab] = useState("phrases"); // phrases | coach
  const [scenario, setScenario] = useState<Phrase | null>(null);
  const [pronounce, setPronounce] = useState<Phrase | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const L = LANG[lang];

  // Reset coach on language switch
  useEffect(() => {
    setMessages([{ role:"assistant", content: lang === "pt"
      ? "Olá! I'm your Portuguese coach. Since you know some Spanish, I'll flag where Portuguese diverges — prepositions, false cognates, pronunciation. Ask me anything or just practice!"
      : "¡Hola! I'm your Spanish coach. Ask me anything — phrases, pronunciation tips, or let's practice a conversation." }]);
  }, [lang]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const txt = input.trim(); setInput("");
    setMessages(p => [...p, { role:"user", content:txt }]);
    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          model:"claude-sonnet-4-20250514", max_tokens:800,
          system: lang === "pt"
            ? "You are a warm European Portuguese coach. User is English-speaking with some Spanish. Always use European Portuguese (Portugal, not Brazil). Highlight where PT differs from Spanish when relevant — prepositions (preciso de), location verb (ficar not estar), gender agreement in obrigado/a, nasal vowels. Keep it conversational and encouraging. Bold the Portuguese when showing translations."
            : "You are a warm Spanish coach. User has some prior Spanish exposure. Keep responses conversational, natural, focused on practical spoken Spanish. Bold the Spanish when showing translations.",
          messages: [...messages, { role:"user", content:txt }].map(m => ({ role:m.role, content:m.content }))
        })
      });
      const d = await res.json();
      setMessages(p => [...p, { role:"assistant", content: d.content?.[0]?.text || "Try again!" }]);
    } catch { setMessages(p => [...p, { role:"assistant", content:"Connection issue, try again." }]); }
    setLoading(false);
  };

  const prompts = lang === "pt"
    ? ["How do I order coffee in Porto?", "Practice: restaurant scene", "What's different from Spanish here?", "How do I say I'm looking for something?"]
    : ["How do I ask for directions?", "Practice: café ordering", "Common phrases for Spain", "How do I apologize politely?"];

  return (
    <div style={{ minHeight:"100vh", background:"#080810", color:"#e8e8f4", fontFamily:"'DM Sans', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet" />

      {/* ── Header ── */}
      <div style={{ background:"#0a0a14", borderBottom:"1px solid #12121e", padding:"0.85rem 1.25rem", display:"flex", alignItems:"center", justifyContent:"space-between", position:"sticky", top:0, zIndex:100 }}>
        <div style={{ display:"flex", alignItems:"baseline", gap:"0.5rem" }}>
          <span style={{ fontFamily:"'Cormorant Garamond', serif", fontSize:"1.4rem", fontWeight:700, color:"#e8e8f4" }}>Língua</span>
          <span style={{ fontSize:"0.6rem", color:"#2a2a40", letterSpacing:"0.15em", textTransform:"uppercase" }}>Language Coach</span>
        </div>
        {/* Lang toggle */}
        <div style={{ display:"flex", background:"#0d0d18", border:"1px solid #1a1a28", borderRadius:"2rem", padding:"0.18rem", gap:"0.1rem" }}>
          {Object.entries(LANG).map(([k, v]) => (
            <button key={k} onClick={() => setLang(k)} style={{ background: lang===k ? v.soft : "transparent", border: lang===k ? `1px solid ${v.border}` : "1px solid transparent", borderRadius:"1.5rem", color: lang===k ? v.accent : "#2a2a44", padding:"0.32rem 0.85rem", fontSize:"0.75rem", cursor:"pointer", fontFamily:"inherit", transition:"all 0.18s", display:"flex", alignItems:"center", gap:"0.3rem" }}>
              {v.flag} {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div style={{ background:"#0a0a14", borderBottom:"1px solid #12121e", display:"flex" }}>
        {[["phrases","📖 Phrasebook"],["coach","💬 Coach"]].map(([key,label]) => (
          <button key={key} onClick={() => setTab(key)} style={{ flex:1, background:"none", border:"none", borderBottom: tab===key ? `2px solid ${L.accent}` : "2px solid transparent", color: tab===key ? L.accent : "#2a2a44", padding:"0.65rem", fontSize:"0.8rem", cursor:"pointer", fontFamily:"inherit", transition:"all 0.15s" }}>{label}</button>
        ))}
      </div>

      {/* ── Phrasebook ── */}
      {tab === "phrases" && (
        <div style={{ maxWidth:"600px", margin:"0 auto" }}>
          {/* Category pills */}
          <div style={{ display:"flex", overflowX:"auto", gap:"0.4rem", padding:"0.85rem 1rem", scrollbarWidth:"none", borderBottom:"1px solid #12121e" }}>
            {CATEGORIES.map(c => (
              <button key={c} onClick={() => setCat(c)} style={{ background: cat===c ? L.soft : "rgba(255,255,255,0.03)", border: cat===c ? `1px solid ${L.border}` : "1px solid #1a1a28", borderRadius:"2rem", color: cat===c ? L.accent : "#33334d", padding:"0.35rem 0.85rem", fontSize:"0.72rem", cursor:"pointer", whiteSpace:"nowrap", fontFamily:"inherit", transition:"all 0.15s", display:"flex", alignItems:"center", gap:"0.3rem" }}>
                {CAT_ICONS[c]} {c}
              </button>
            ))}
          </div>

          {/* Phrase list */}
          <div style={{ padding:"0 1.25rem 3rem" }}>
            {PHRASES[cat].map((phrase, i) => (
              <PhraseCard key={i} phrase={phrase} lang={lang} onScenario={setScenario} onPronounce={setPronounce} />
            ))}
          </div>
        </div>
      )}

      {/* ── Coach ── */}
      {tab === "coach" && (
        <div style={{ maxWidth:"600px", margin:"0 auto", display:"flex", flexDirection:"column", height:"calc(100vh - 108px)" }}>
          {/* Messages */}
          <div style={{ flex:1, overflowY:"auto", padding:"1rem 1.25rem", display:"flex", flexDirection:"column", gap:"0.65rem", scrollbarWidth:"thin", scrollbarColor:"#1a1a28 transparent" }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display:"flex", justifyContent: m.role==="user" ? "flex-end" : "flex-start" }}>
                <div style={{ maxWidth:"88%", background: m.role==="user" ? "rgba(139,92,246,0.15)" : "rgba(255,255,255,0.04)", border:`1px solid ${m.role==="user" ? "rgba(139,92,246,0.28)" : "#14141f"}`, borderRadius: m.role==="user" ? "1rem 1rem 0.25rem 1rem" : "1rem 1rem 1rem 0.25rem", padding:"0.65rem 0.9rem", fontSize:"0.83rem", lineHeight:1.6, color: m.role==="user" ? "#d8d0ff" : "#b8b8d4", whiteSpace:"pre-wrap" }}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display:"flex", gap:"0.35rem", padding:"0.4rem 0.9rem" }}>
                {[0,1,2].map(i => <div key={i} style={{ width:"5px", height:"5px", borderRadius:"50%", background:"#222235", animation:"bounce 0.9s ease-in-out infinite", animationDelay:`${i*0.13}s` }} />)}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Suggested prompts */}
          <div style={{ padding:"0.5rem 1.25rem 0", display:"flex", gap:"0.4rem", flexWrap:"wrap" }}>
            {prompts.map(p => (
              <button key={p} onClick={() => setInput(p)} style={{ background:"rgba(255,255,255,0.03)", border:"1px solid #1a1a28", borderRadius:"1rem", color:"#2d2d48", fontSize:"0.63rem", padding:"0.25rem 0.65rem", cursor:"pointer", fontFamily:"inherit" }}>{p}</button>
            ))}
          </div>

          {/* Input */}
          <div style={{ padding:"0.65rem 1.25rem 1rem", display:"flex", gap:"0.5rem" }}>
            <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder={`Ask your ${L.label} coach…`}
              style={{ flex:1, background:"rgba(255,255,255,0.04)", border:"1px solid #1a1a28", borderRadius:"0.55rem", color:"#e8e8f4", padding:"0.65rem 1rem", fontSize:"0.83rem", outline:"none", fontFamily:"inherit" }} />
            <button onClick={send} disabled={loading||!input.trim()} style={{ background: loading||!input.trim() ? "rgba(139,92,246,0.12)" : "#6d28d9", border:"none", borderRadius:"0.55rem", color:"white", padding:"0.65rem 1.1rem", cursor: loading||!input.trim() ? "not-allowed" : "pointer", fontSize:"0.9rem", transition:"background 0.15s" }}>▸</button>
          </div>
        </div>
      )}

      {/* Modals */}
      {scenario && <ScenarioModal phrase={scenario} lang={lang} onClose={()=>setScenario(null)} />}
      {pronounce && <PronounceModal phrase={pronounce} lang={lang} onClose={()=>setPronounce(null)} />}

      <style>{`
        @keyframes breathe { 0%,100%{transform:scale(0.95);opacity:0.7} 50%{transform:scale(1.05);opacity:1} }
        @keyframes bounce { 0%,100%{transform:translateY(0);opacity:0.3} 50%{transform:translateY(-4px);opacity:1} }
        ::-webkit-scrollbar{width:3px;height:3px}
        ::-webkit-scrollbar-thumb{background:#1a1a28;border-radius:2px}
        input::placeholder{color:#1e1e30}
        input:focus{border-color:#2a2a44!important}
        button:hover{opacity:0.85}
      `}</style>
    </div>
  );
}
