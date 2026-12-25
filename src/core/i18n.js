/* The words on screen. English is the key; a language without a line shows the English. */
import { save } from "./save.js";
export const LANGS = [["en", "ENGLISH"], ["es", "ESPAÑOL"], ["de", "DEUTSCH"], ["fr", "FRANÇAIS"], ["ru", "РУССКИЙ"], ["sv", "SVENSKA"], ["pt", "PORTUGUÊS"]];
const ORDER = ["es", "de", "fr", "ru", "sv", "pt"];
const WORDS = {
  "Level {n}": ["Nivel {n}", "Level {n}", "Niveau {n}", "Уровень {n}", "Nivå {n}", "Nível {n}"],
  "PLAY": ["JUGAR", "SPIELEN", "JOUER", "ИГРАТЬ", "SPELA", "JOGAR"],
  "Continue": ["Continuar", "Weiter", "Continuer", "Дальше", "Fortsätt", "Continuar"],
  "Claim": ["Recoger", "Abholen", "Récupérer", "Забрать", "Hämta", "Pegar"],
  "Free": ["Gratis", "Gratis", "Gratuit", "Даром", "Gratis", "Grátis"],
  "Home": ["Inicio", "Start", "Accueil", "Домой", "Hem", "Início"],
  "Restart": ["Reiniciar", "Neustart", "Recommencer", "Заново", "Börja om", "Reiniciar"],
  "Yes": ["Sí", "Ja", "Oui", "Да", "Ja", "Sim"], "No": ["No", "Nein", "Non", "Нет", "Nej", "Não"],
  "PAUSE": ["PAUSA", "PAUSE", "PAUSE", "ПАУЗА", "PAUS", "PAUSA"],
  "SETTINGS": ["AJUSTES", "EINSTELLUNGEN", "RÉGLAGES", "НАСТРОЙКИ", "INSTÄLLNINGAR", "AJUSTES"],
  "Languages": ["Idiomas", "Sprachen", "Langues", "Языки", "Språk", "Idiomas"],
  "Support": ["Ayuda", "Hilfe", "Aide", "Помощь", "Hjälp", "Ajuda"],
  "TIME IS UP!": ["¡SE ACABÓ EL TIEMPO!", "ZEIT ABGELAUFEN!", "TEMPS ÉCOULÉ !", "ВРЕМЯ ВЫШЛО!", "TIDEN ÄR UTE!", "ACABOU O TEMPO!"],
  "NO MORE MOVES": ["SIN MOVIMIENTOS", "KEINE ZÜGE MEHR", "PLUS DE COUPS", "НЕТ ХОДОВ", "INGA FLER DRAG", "SEM JOGADAS"],
  "ARE YOU SURE?": ["¿SEGURO?", "BIST DU SICHER?", "VRAIMENT ?", "ВЫ УВЕРЕНЫ?", "ÄR DU SÄKER?", "TEM CERTEZA?"],
  "You will lose your achievements!": ["¡Perderás tus logros!", "Du verlierst deine Erfolge!", "Tu perdras tes récompenses !", "Вы потеряете награды!", "Du förlorar dina framsteg!", "Você vai perder suas conquistas!"],
  "Hold to see the board": ["Mantén para ver el tablero", "Halten, um das Regal zu sehen", "Maintenir pour voir l'étagère", "Удерживайте, чтобы видеть поле", "Håll för att se hyllorna", "Segure para ver as prateleiras"],
  "Shuffle the board to keep playing": ["Mezcla para seguir jugando", "Mische und spiele weiter", "Mélange pour continuer", "Перемешайте и играйте дальше", "Blanda och fortsätt spela", "Embaralhe para continuar"],
  "Level Complete!": ["¡Nivel superado!", "Level geschafft!", "Niveau réussi !", "Уровень пройден!", "Nivån klar!", "Nível completo!"],
  "Select Boosters": ["Elige potenciadores", "Booster wählen", "Choisis tes bonus", "Выберите бустеры", "Välj hjälpmedel", "Escolha os reforços"],
  "Hard Level": ["Nivel difícil", "Schweres Level", "Niveau difficile", "Сложный уровень", "Svår nivå", "Nível difícil"],
  "Super Hard Level": ["Nivel superdifícil", "Superschweres Level", "Niveau très difficile", "Очень сложный уровень", "Supersvår nivå", "Nível superdifícil"],
  "Daily Bonus": ["Bono diario", "Tagesbonus", "Bonus du jour", "Ежедневный бонус", "Daglig bonus", "Bônus diário"],
  "Daily Tasks": ["Tareas diarias", "Tagesaufgaben", "Tâches du jour", "Задания дня", "Dagens uppdrag", "Tarefas diárias"],
  "Lucky Spin": ["Ruleta", "Glücksrad", "Roue", "Колесо удачи", "Lyckohjul", "Roleta"],
  "More Lives!": ["¡Más vidas!", "Mehr Leben!", "Plus de vies !", "Больше жизней!", "Fler liv!", "Mais vidas!"],
  "Get Shields": ["Consigue escudos", "Schilde holen", "Boucliers", "Щиты", "Skaffa sköldar", "Ganhe escudos"],
  "Star Chest": ["Cofre estelar", "Sternentruhe", "Coffre étoile", "Звёздный сундук", "Stjärnkista", "Baú estrela"],
  "Butterfly Chest": ["Cofre mariposa", "Schmetterlingstruhe", "Coffre papillon", "Сундук бабочек", "Fjärilskista", "Baú borboleta"],
  "Current Streak:": ["Racha actual:", "Aktuelle Serie:", "Série en cours :", "Текущая серия:", "Nuvarande svit:", "Sequência atual:"],
  "SHOP": ["TIENDA", "SHOP", "BOUTIQUE", "МАГАЗИН", "BUTIK", "LOJA"],
  "COLLECTIONS": ["COLECCIONES", "SAMMLUNGEN", "COLLECTIONS", "КОЛЛЕКЦИИ", "SAMLINGAR", "COLEÇÕES"],
  "Good!": ["¡Bien!", "Gut!", "Bien !", "Хорошо!", "Bra!", "Bom!"], "Nice!": ["¡Genial!", "Schön!", "Joli !", "Отлично!", "Fint!", "Legal!"],
  "Great!": ["¡Muy bien!", "Toll!", "Super !", "Здорово!", "Toppen!", "Ótimo!"], "Wow!": ["¡Guau!", "Wow!", "Waouh !", "Вау!", "Wow!", "Uau!"],
  "Awesome!": ["¡Increíble!", "Fantastisch!", "Génial !", "Потрясающе!", "Grymt!", "Incrível!"], "Half-Way!": ["¡A medio camino!", "Halbzeit!", "À mi-chemin !", "Полпути!", "Halvvägs!", "Metade!"],
  "Almost there!": ["¡Ya casi!", "Fast geschafft!", "Presque !", "Почти!", "Nästan klar!", "Quase lá!"],
};
export function t(key, vars) {
  const row = WORDS[key], at = ORDER.indexOf(save.settings.lang);
  let s = (at >= 0 && row && row[at]) || key;
  if (vars) for (const k in vars) s = s.replace(`{${k}}`, vars[k]);
  return s;
}
