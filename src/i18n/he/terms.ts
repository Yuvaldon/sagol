// The words of the product (D-610): one for each thing and each act, on every screen. A text is written in them, and
// `npm run check:terms` stops a word that one of them took the place of. No file of the app reads this list.
//
// A new term, or a change of one, is the owner's to choose (rule 10): it is a word he reads on every screen.

export interface Term {
  /** The word that is used. */
  readonly word: string
  /** What it says, where it could be taken for something else. */
  readonly means: string
  /** The words it took the place of. In a list they match whole words, with the letters Hebrew joins to their start. */
  readonly insteadOf: RegExp
  /** Texts that prove the line: one it stops, and those it must let be. The check reads them first. */
  readonly stops: string
  readonly lets?: readonly string[]
  /** The texts where the other word is right, by key, each with its reason. */
  readonly except?: Readonly<Record<string, string>>
}

/** Whole words, alone or after the letters that join a word at its start ("מהיומן", "ביומן"). */
function words(...forms: readonly string[]): RegExp {
  return new RegExp(`(?<![א-ת])[ושהבכלמ]{0,3}(?:${forms.join('|')})(?![א-ת])`)
}

export const TERMS: readonly Term[] = [
  // What a soldier asks for and gets
  { word: 'יציאה', means: 'days away, once approved; until then it is a בקשה. Its kind is a סוג יציאה', insteadOf: words('היעדרות', 'היעדרויות'), stops: 'סוגי היעדרות' },
  { word: 'יציאת סבב', means: 'the ordinary turn at home; סבב alone is the period of service', insteadOf: words('סבבי? ה?יציא(?:ה|ות)'), stops: 'תכנון סבבי יציאות', lets: ['הסבב שלי'] },
  {
    word: 'נוכח / לא נוכח',
    means: 'whether a soldier is with the unit, never where they are (D-509)',
    insteadOf: words('בבית', 'בבסיס', 'לבסיס', 'חסרים'),
    stops: 'בבית גם בימים הקרובים',
    except: { 'presence.groups.home': 'one of the four groups the owner set for דוח 1 (D-504)' },
  },
  { word: 'ממתין', means: 'a request with no answer yet', insteadOf: words('מחכה', 'מחכים', 'מחכות'), stops: 'אין בקשות שמחכות' },
  { word: 'נדחתה', means: 'a request that was answered with a no', insteadOf: /בקשה[^.]* לא אושרה/, stops: 'הבקשה הקודמת לא אושרה', lets: ['לא מאושרת בגיליון'] },
  { word: 'סטטוס', means: 'where a request stands; מצב is a mode of the screen', insteadOf: /לפי מצב|מצב הבקש/, stops: 'הבקשות לפי מצב', lets: ['סגירת מצב מיקוד'] },

  // The screens
  { word: 'יומן', means: 'the main screen; לוח שנה is its month', insteadOf: /(?<![א-ת])ו?(?:[הבלמ]|[בשמ]ה)?לוח(?![א-ת])(?! ה?שנה)/, stops: 'הם ייעלמו מהרשימה ומהלוח', lets: ['לוח השנה של היחידה', 'אפשר לבדוק ולשלוח שוב', 'לוחם'] },
  { word: 'גאנט', means: 'the view with a row for each soldier', insteadOf: /ציר ה?זמן/, stops: 'ציר זמן' },
  { word: 'אפליקציה', means: 'סגול itself', insteadOf: words('מערכת'), stops: 'הגישה למערכת' },
  { word: 'התראות', means: 'what the app tells a person', insteadOf: words('עדכונים'), stops: 'עדכונים חדשים', lets: ['הבקשה שלך עודכנה'] },

  // People and the unit
  { word: 'יחידה', means: 'a unit of any size', insteadOf: words('מסגרת', 'ארגון'), stops: 'אין חיילים במסגרת הזאת' },
  { word: 'דרג', means: 'מ״פ, מ״מ, מ״כ and the like', insteadOf: words('פיקודי', 'פיקודיים'), stops: 'דרגים פיקודיים', lets: ['פיקוד מחלקה'] },
  { word: 'כרטיס חייל', means: 'all there is about a soldier', insteadOf: /כרטיס אדם/, stops: 'כרטיס אדם' },
  { word: 'קישור', means: 'an account to its soldier, and ניתוק for its end', insteadOf: /(?:לחבר|חיבור|יתחבר|להתחבר|מתחבר|מחובר) לחייל|שויך|שיוך/, stops: 'מי שמחובר לחייל', lets: ['אין חיבור לשרת', 'מחובר בתור', 'שיבוץ'] },
  { word: 'מייל', means: 'an address or a message', insteadOf: words('דוא["״]ל', 'אימייל'), stops: 'הדוא״ל שונה מהכרטיס' },

  // Acts, each as a noun
  { word: 'עריכה', means: 'the act; what it did is עודכן', insteadOf: words('תיקון'), stops: 'תיקון השם' },
  { word: 'הזזה', means: 'of dates and of order; העברה is to another unit or to the archive', insteadOf: /העברה למ[עט]ל?ה/, stops: 'העברה למעלה', lets: ['העברה ליחידה אחרת'] },
  { word: 'ניקוי', means: 'of a choice or a filter; ביטול is of a request or a permission', insteadOf: /ביטול ה(?:בחירה|סינון)/, stops: 'ביטול הבחירה', lets: ['ביטול הבקשה'] },
  { word: 'התנתקות', means: 'from the account', insteadOf: /יציאה מהחשבון/, stops: 'יציאה מהחשבון' },
  { word: 'סגירה', means: 'of a mode of the screen; יציאה is a soldier\'s', insteadOf: /יציאה ממצב/, stops: 'יציאה ממצב מיקוד' },
  {
    word: 'a noun: הוספה, פתיחה, אישור',
    means: 'the form of every button and switch; a question keeps its verb ("לבטל את הבקשה?")',
    insteadOf: /^(?:(?:הוסף|פתח|בחר|שמור|מחק|ערוך|בטל|שלח)(?![א-ת])|ל(?:הוסיף|פתוח|אשר|הציג|כתוב|ספור|קשר|שמור|מחוק|ערוך|בטל|שלוח|העביר|בחור)(?![א-ת])(?!.*\?))/,
    stops: 'לאשר מיד',
    lets: ['לבטל את היציאה?', 'לוחם', 'לפחות'],
    except: {
      'screens.join.addTo': 'the owner\'s own wording of a request to join (D-549)',
      'myLeaves.updateVerbs.reopened': 'what someone did, told of them',
    },
  },

  // Small words
  { word: 'ללא', means: 'a choice of nothing; a sentence may say בלי', insteadOf: /^בלי [^.,:]*$/, stops: 'בלי צבע', lets: ['בלי תאריך, ההרשאה מתחילה עכשיו.'] },
  { word: 'אין עדיין', means: 'an empty list', insteadOf: /עדיין אין|עוד אין/, stops: 'עדיין אין תגיות' },
  { word: 'אי אפשר', means: 'what cannot be done', insteadOf: /(?<![א-ת])לא ניתן(?![א-ת])|לא הצלחנו/, stops: 'לא ניתן לקרוא את הקובץ', lets: ['עדיין לא ניתנה לו גישה'] },
]
