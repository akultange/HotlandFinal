// The legal pages: the privacy policy, the cookie policy, the terms of use, the consent to the processing of personal
// data. Written to Russian law as it stands on the date of the edition (site.ts, legal.edition), and describing the
// site as it works: the forms' requests wait on the Russian hosting (public/api/index.php) and reach the managers'
// Telegram and the club's Bitrix24 CRM; the anonymous counts (scripts/track.ts) carry nothing personal; the IP
// address is kept only as a hash, for a day, against abuse; Metrica runs with Webvisor off. Change the site, change
// these.
import { say, type Lang } from './i18n';
import { site } from './site';

type Block = string | readonly string[];
interface Part {
  h: string;
  body: readonly Block[];
}
interface LegalDoc {
  title: string;
  description: string;
  parts: readonly Part[];
}
export const LEGAL = ['privacy', 'cookies', 'terms', 'consent'] as const;
export type LegalKey = (typeof LEGAL)[number];

export function legalDoc(key: LegalKey, lang: Lang): LegalDoc {
  const op = site.legal.name[lang],
    inn = site.legal.inn,
    ogrn = site.legal.ogrn,
    addr = site.legal.address[lang],
    mail = site.email;
  const p = (s: string) => `/${lang}/${s}/`;
  return say(lang, ru, en, zh)(key);

  function ru(k: LegalKey): LegalDoc {
    const who = `${op} (ИНН ${inn}, ОГРН ${ogrn}, адрес: ${addr})`;
    if (k === 'privacy')
      return {
        title: 'Политика конфиденциальности',
        description:
          'Как HOTLAND обрабатывает и защищает персональные данные посетителей сайта: какие данные, зачем, на каком основании, как долго и как отозвать согласие.',
        parts: [
          {
            h: 'Общие положения',
            body: [
              `Эта политика определяет, как ${who}, далее — «Оператор» или «мы», обрабатывает и защищает персональные данные посетителей сайта HOTLAND (далее — «Сайт»).`,
              'Политика составлена в соответствии с Федеральным законом от 27.07.2006 № 152-ФЗ «О персональных данных» (далее — «Закон») и опубликована на Сайте в свободном доступе (ч. 2 ст. 18.1 Закона).',
              'Мы обрабатываем персональные данные законно и справедливо, только для целей, названных ниже, и только в том объёме, который для них нужен.',
            ],
          },
          {
            h: 'Заявки: бронь, обратный звонок, вопрос',
            body: [
              'Зачем: чтобы ответить на вашу заявку и связаться с вами по ней.',
              [
                'данные: имя, номер телефона, удобный способ связи и то, что вы сами указали в заявке (дата и время визита, число гостей, повод, пожелания, текст вопроса);',
                'чьи: посетителей Сайта, отправивших заявку;',
                'основание: ваше согласие (п. 1 ч. 1 ст. 6 Закона), а для брони также действия по заключению договора по вашей инициативе (п. 5 ч. 1 ст. 6 Закона);',
                'срок: пока заявка рассматривается и исполняется, но не дольше 1 года с даты её получения.',
              ],
            ],
          },
          {
            h: 'Отклики на вакансии',
            body: [
              'Зачем: чтобы рассмотреть ваш отклик и связаться с вами.',
              [
                'данные: имя, номер телефона, удобный способ связи, желаемая роль и то, что вы сами рассказали о себе;',
                'чьи: соискателей, отправивших отклик через Сайт;',
                'основание: ваше согласие (п. 1 ч. 1 ст. 6 Закона);',
                'срок: пока отклик рассматривается, но не дольше 6 месяцев с даты его получения.',
              ],
            ],
          },
          {
            h: 'Яндекс Метрика',
            body: [
              'Зачем: чтобы понимать, какие страницы смотрят и какие кнопки нажимают, и делать Сайт удобнее. Только если вы нажали «Принять» в окне cookie.',
              [
                'данные: файлы cookie и идентификаторы Яндекс Метрики, IP-адрес, сведения о браузере и устройстве, адреса просмотренных страниц, действия на Сайте (переходы, нажатия), источник перехода, дата и время;',
                'чьи: посетителей Сайта, давших согласие;',
                `основание: ваше согласие (п. 1 ч. 1 ст. 6 Закона); отозвать его можно в один клик в [настройках cookie](#cookie-settings);`,
                'срок: до отзыва согласия; cookie Метрики хранятся в вашем браузере не дольше 1 года.',
              ],
            ],
          },
          {
            h: 'Работа и безопасность Сайта',
            body: [
              'Зачем: чтобы защищать формы Сайта от злоупотреблений.',
              [
                'данные: IP-адрес, только в зашифрованном виде (как хеш), и время отправки формы;',
                'чьи: посетителей Сайта, отправляющих формы;',
                'основание: законный интерес Оператора в защите Сайта, не нарушающий ваших прав (п. 7 ч. 1 ст. 6 Закона);',
                'срок: не дольше 24 часов.',
              ],
              'Кроме того, Сайт без cookie считает просмотры страниц и нажатия на кнопки (бронь, звонок, мессенджеры, маршрут): страницу, язык, сайт, с которого вы пришли, и тип устройства. По этим сведениям нельзя определить, кто вы; персональными данными они не являются.',
              'Мы не обрабатываем специальные категории персональных данных (например, о здоровье или убеждениях) и биометрические данные. Пожалуйста, не указывайте такие сведения в заявках.',
              'Сайт предназначен только для совершеннолетних. Мы сознательно не обрабатываем данные лиц младше 18 лет; если узнаем, что получили такие данные, уничтожим их.',
            ],
          },
          {
            h: 'Как мы обрабатываем данные',
            body: [
              'С данными совершаются действия: сбор, запись, систематизация, накопление, хранение, уточнение (обновление, изменение), извлечение, использование, передача (предоставление, доступ), блокирование, удаление, уничтожение. Обработка смешанная: с использованием средств автоматизации и без них.',
              'Запись, систематизация, накопление, хранение, уточнение и извлечение персональных данных граждан Российской Федерации ведутся с использованием баз данных, находящихся на территории Российской Федерации (ч. 5 ст. 18 Закона).',
              'Заявку видят только менеджеры клуба, которым она нужна для ответа. Чтобы она дошла до них быстро, она пересылается в рабочий чат менеджеров в мессенджере Telegram. Серверы Telegram и серверы, через которые идёт пересылка, находятся за пределами Российской Федерации, поэтому это трансграничная передача: мы осуществляем её в порядке ст. 12 Закона и передаём только то, что нужно для ответа на заявку.',
              'Заявки хранятся и обрабатываются в нашей CRM-системе «Битрикс24». Её предоставляет ООО «1С-Битрикс» (ИНН 7717586110, 109544, г. Москва, б-р Энтузиастов, д. 2), которое обрабатывает данные на серверах в России, по нашему поручению и в соответствии со своей [политикой обработки персональных данных](https://bitrix24.ru/about/privacy.php).',
              'Данные Яндекс Метрики обрабатывает ООО «ЯНДЕКС» (ИНН 7736207543, 119021, г. Москва, ул. Льва Толстого, д. 16) на серверах в России, по нашему поручению и в соответствии со своей [политикой конфиденциальности](https://yandex.ru/legal/confidential/).',
              'Других получателей нет: мы не продаём ваши данные и не передаём их для рекламы. Государственным органам данные предоставляются только в случаях, прямо предусмотренных законом.',
              'Решения, порождающие для вас юридические последствия, не принимаются на основании исключительно автоматизированной обработки.',
            ],
          },
          {
            h: 'Защита данных',
            body: [
              'Мы принимаем правовые, организационные и технические меры, чтобы защитить данные от неправомерного доступа, изменения, распространения и уничтожения (ст. 18.1 и 19 Закона), в том числе:',
              [
                'данные передаются только по защищённому соединению (HTTPS);',
                'заявки, ожидающие доставки, хранятся в закрытом разделе сервера и удаляются после доставки;',
                'доступ к заявкам есть только у сотрудников, которым он нужен для работы;',
                'назначено лицо, ответственное за организацию обработки персональных данных;',
                'частота отправки форм ограничена, чтобы защитить их от злоупотреблений.',
              ],
            ],
          },
          {
            h: 'Ваши права',
            body: [
              'Вы вправе:',
              [
                'получить сведения об обработке ваших персональных данных;',
                'потребовать уточнить, заблокировать или уничтожить данные, если они неполные, устаревшие, неточные, незаконно получены или не нужны для заявленной цели;',
                'в любой момент отозвать согласие на обработку;',
                'обжаловать наши действия в Роскомнадзоре или в суде.',
              ],
              `Запрос направьте на ${mail} или письмом по адресу: ${addr}. Укажите, как с вами связаться и какие данные вы отправляли (например, номер телефона из заявки). Мы ответим в течение 10 рабочих дней с даты получения запроса; этот срок может быть продлён не более чем на 5 рабочих дней, о чём мы сообщим с указанием причин.`,
            ],
          },
          {
            h: 'Когда данные уничтожаются',
            body: [
              'Данные уничтожаются в течение 30 дней после того, как достигнута цель обработки, истёк срок, указанный выше, или вы отозвали согласие, если нет иного законного основания продолжать обработку (ст. 21 Закона). Уничтожение подтверждается в порядке, установленном Роскомнадзором.',
            ],
          },
          {
            h: 'Cookie',
            body: [
              `Какие cookie использует Сайт и как от них отказаться, описано в [политике cookie](${p('cookies')}).`,
            ],
          },
          {
            h: 'Изменения и контакты',
            body: [
              'Мы можем обновлять эту политику; новая редакция действует с момента публикации на этой странице. Дата редакции указана под названием страницы.',
              `Оператор: ${op}, ИНН ${inn}, ОГРН ${ogrn}, адрес: ${addr}, электронная почта: ${mail}.`,
            ],
          },
        ],
      };
    if (k === 'cookies')
      return {
        title: 'Политика cookie',
        description:
          'Какие cookie и данные в браузере использует сайт HOTLAND, зачем, как долго они хранятся и как отказаться.',
        parts: [
          {
            h: 'Что такое cookie',
            body: [
              'Cookie — небольшие файлы, которые сайт сохраняет в вашем браузере; так же работает и локальное хранилище браузера. Они помогают сайту работать, а с вашего согласия — понимать, как им пользуются.',
            ],
          },
          {
            h: 'Необходимые',
            body: [
              'Их сохраняет сам Сайт, только в вашем браузере, и никуда не передаёт. По ним нельзя определить, кто вы, поэтому согласия они не требуют. Удалить их можно в настройках браузера, но тогда Сайт будет снова спрашивать о возрасте и выборе cookie.',
              [
                'подтверждение возраста 18+ — только в этой вкладке и не дольше получаса после последней открытой страницы;',
                'ваш ответ в окне cookie — 1 год;',
                'выбранный язык и мелкие настройки показа (например, чтобы вступление не повторялось при каждом визите) — пока вы их не удалите.',
              ],
            ],
          },
          {
            h: 'Аналитические — только с вашего согласия',
            body: [
              'Яндекс Метрика (ООО «ЯНДЕКС») помогает понять, какие страницы смотрят и какие кнопки нажимают, чтобы делать Сайт удобнее. Она подключается, только если вы нажали «Принять». Метрика использует cookie, в том числе:',
              [
                '_ym_uid — анонимный идентификатор посетителя, до 1 года;',
                '_ym_d — дата первого визита, до 1 года;',
                '_ym_isad — проверка блокировщика рекламы, до 2 суток;',
                'служебные cookie Метрики и cookie на доменах Яндекса — их полный список приведён в [справке Яндекс Метрики](https://yandex.ru/support/metrica/).',
              ],
              'Метрика получает сведения о браузере и устройстве, IP-адрес, адреса просмотренных страниц и действия на них. Запись сеансов (Вебвизор) не используется.',
            ],
          },
          {
            h: 'Битрикс24',
            body: [
              'Заявки с Сайта попадают в CRM-систему клуба «Битрикс24» напрямую с его сервера, поэтому Битрикс24 не загружает в вашем браузере ни скриптов, ни cookie. Других сторонних cookie, кроме Яндекс Метрики, на Сайте нет.',
            ],
          },
          {
            h: 'Как отказаться или передумать',
            body: [
              'Откройте [настройки cookie](#cookie-settings) (ссылка есть внизу каждой страницы) и выберите «Только необходимые»: Метрика отключится, а её cookie и данные, которые она хранит в браузере, будут удалены. Там же можно снова дать согласие.',
              'Можно также удалить или заблокировать cookie в настройках браузера.',
              'Ваш ответ хранится 1 год, после чего Сайт спросит снова.',
            ],
          },
          {
            h: 'Контакты',
            body: [
              `Вопросы о cookie и персональных данных присылайте на ${mail}. Как мы обрабатываем персональные данные, описано в [политике конфиденциальности](${p('privacy')}).`,
            ],
          },
        ],
      };
    if (k === 'terms')
      return {
        title: 'Пользовательское соглашение',
        description:
          'Условия использования сайта HOTLAND: возраст 18+, заявки и бронирование, правила клуба, права на материалы сайта.',
        parts: [
          {
            h: 'Общие положения',
            body: [
              `Это соглашение определяет условия использования сайта HOTLAND (далее — «Сайт»). Сайтом управляет ${op} (ИНН ${inn}, ОГРН ${ogrn}), далее — «Клуб» или «мы».`,
              'Пользуясь Сайтом, вы подтверждаете, что прочитали соглашение и принимаете его условия. Если вы с ними не согласны, пожалуйста, не пользуйтесь Сайтом.',
            ],
          },
          {
            h: 'Только для совершеннолетних',
            body: [
              'Сайт и клуб HOTLAND предназначены только для лиц, достигших 18 лет (информационная продукция 18+). Входя на Сайт, вы подтверждаете, что вам исполнилось 18 лет.',
            ],
          },
          {
            h: 'Информация на Сайте',
            body: [
              'Сведения на Сайте — о программе, меню, ценах, членстве и залах — носят информационный характер, могут меняться и не являются публичной офертой (ст. 437 Гражданского кодекса РФ). Действующие условия сообщает менеджер клуба.',
              'Фотографии и изображения передают атмосферу клуба и могут отличаться от действительности в деталях.',
            ],
          },
          {
            h: 'Заявки и бронирование',
            body: [
              'Заявка на Сайте — это просьба связаться с вами, а не бронь. Бронь действует, когда менеджер клуба подтвердил её вам по телефону или в мессенджере.',
              'Условия брони — депозит или минимальный счёт, время, на которое держится стол, порядок отмены — менеджер сообщает до подтверждения.',
              'Мы можем отказать в брони, например если на выбранное время нет мест.',
              'В заявке указывайте свои данные. Указывая данные другого человека, вы подтверждаете, что он согласен на их передачу и обработку.',
            ],
          },
          {
            h: 'Посещение клуба',
            body: [
              'Вход — только с 18 лет и по документу, удостоверяющему личность.',
              `В клубе действуют [правила дома](${p('about')}#rules): телефон остаётся у входа в запечатанном чехле, фото- и видеосъёмка запрещены, действует дресс-код.`,
              'Клуб вправе не пустить или попросить покинуть клуб гостя, который младше 18 лет, не предъявил документ, находится в состоянии сильного опьянения, нарушает правила дома или общественный порядок.',
            ],
          },
          {
            h: 'Права на материалы Сайта',
            body: [
              'Тексты, фотографии, видео, графика, логотип и оформление Сайта принадлежат Клубу или используются им с разрешения правообладателей и охраняются законом (часть четвёртая Гражданского кодекса РФ). Копировать, распространять и использовать их без письменного разрешения Клуба нельзя.',
            ],
          },
          {
            h: 'Что нельзя делать на Сайте',
            body: [
              [
                'отправлять ложные заявки, спам и сообщения от чужого имени;',
                'вмешиваться в работу Сайта, обходить его защиту, собирать с него данные автоматически;',
                'использовать Сайт для действий, нарушающих закон или права других людей.',
              ],
            ],
          },
          {
            h: 'Ответственность',
            body: [
              'Сайт предоставляется «как есть». Мы стараемся, чтобы он работал без перебоев, а сведения на нём были точными, но не гарантируем этого и не отвечаем за временную недоступность Сайта.',
              'На Сайте есть ссылки на сторонние сервисы — мессенджеры и карты. Мы не отвечаем за их работу и за то, как они обрабатывают данные.',
              'Ответственность ограничена в пределах, допускаемых законом; это не ограничивает ваших прав как потребителя.',
            ],
          },
          {
            h: 'Персональные данные',
            body: [
              `Как мы обрабатываем персональные данные, описано в [политике конфиденциальности](${p('privacy')}) и [политике cookie](${p('cookies')}). Согласие на обработку данных из форм оформляется отдельным документом: [согласие на обработку персональных данных](${p('consent')}).`,
            ],
          },
          {
            h: 'Изменения, право и споры',
            body: [
              'Мы можем изменять соглашение; новая редакция действует с момента публикации на этой странице.',
              'К соглашению применяется право Российской Федерации. Споры решаются переговорами, а если договориться не удалось — в суде в порядке, установленном законодательством Российской Федерации.',
              `Связаться с нами: ${mail}.`,
            ],
          },
        ],
      };
    return {
      title: 'Согласие на обработку персональных данных',
      description:
        'Согласие на обработку персональных данных, которое дают, отправляя форму на сайте HOTLAND: кому, какие данные, зачем, на какой срок и как его отозвать.',
      parts: [
        {
          h: 'Кому',
          body: [
            `Отмечая в форме на сайте HOTLAND поле «Даю согласие на обработку персональных данных» и отправляя форму, я свободно, своей волей и в своём интересе даю ${who}, далее — «Оператор», согласие на обработку моих персональных данных на условиях ниже (ст. 9 Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных», далее — «Закон»).`,
          ],
        },
        {
          h: 'Цель',
          body: [
            'Рассмотреть и исполнить мою заявку — бронь, обратный звонок, ответ на вопрос или отклик на вакансию — и связаться со мной по ней.',
          ],
        },
        {
          h: 'Какие данные',
          body: [
            'Имя; номер телефона; удобный способ связи; сведения, которые я указал(а) в форме: дата и время визита, число гостей, повод, пожелания, текст вопроса, а для отклика — желаемая роль и сведения о себе.',
          ],
        },
        {
          h: 'Какие действия',
          body: [
            'Сбор, запись, систематизация, накопление, хранение, уточнение (обновление, изменение), извлечение, использование, передача (предоставление, доступ), блокирование, удаление, уничтожение — с использованием средств автоматизации и без них.',
            'Я согласен(на), что для доставки менеджерам Оператора заявка передаётся в мессенджер Telegram, серверы которого находятся за пределами Российской Федерации (трансграничная передача, ст. 12 Закона).',
            'Я согласен(на), что Оператор может поручить обработку ООО «1С-Битрикс» (ИНН 7717586110, адрес: 109544, г. Москва, б-р Энтузиастов, д. 2, эт. 13, пом. 8-19), которое предоставляет Оператору CRM-систему «Битрикс24»; данные хранятся на серверах в России.',
          ],
        },
        {
          h: 'Срок и отзыв',
          body: [
            'Согласие действует до достижения цели обработки, но не дольше 1 года (для отклика на вакансию — 6 месяцев) с даты отправки формы.',
            `Я могу отозвать согласие в любой момент, написав на ${mail} или по адресу: ${addr}. После отзыва Оператор прекращает обработку и уничтожает данные в течение 30 дней, если нет иного законного основания для обработки (ч. 5 ст. 21 Закона).`,
            `Как Оператор обрабатывает данные и какие у меня права, описано в [политике конфиденциальности](${p('privacy')}).`,
          ],
        },
      ],
    };
  }

  function en(k: LegalKey): LegalDoc {
    const who = `${op} (INN ${inn}, OGRN ${ogrn}, registered address: ${addr})`;
    const ruNote = 'This English version is provided for convenience; the Russian version prevails.';
    if (k === 'privacy')
      return {
        title: 'Privacy policy',
        description:
          'How HOTLAND processes and protects the personal data of its site’s visitors: what data, why, on what grounds, for how long, and how to withdraw consent.',
        parts: [
          {
            h: 'General provisions',
            body: [
              `This policy sets out how ${who}, the “Operator” or “we”, processes and protects the personal data of visitors to the HOTLAND website (the “Site”).`,
              'It follows Federal Law No. 152-FZ of 27 July 2006 “On Personal Data” (the “Law”) and is published openly on the Site (Article 18.1(2) of the Law).',
              'We process personal data lawfully and fairly, only for the purposes named below and only to the extent they require.',
              ruNote,
            ],
          },
          {
            h: 'Requests: bookings, call-backs, questions',
            body: [
              'Why: to answer your request and contact you about it.',
              [
                'data: name, phone number, preferred way of contact, and what you yourself put in the request (date and time of the visit, number of guests, occasion, wishes, the text of a question);',
                'whose: visitors to the Site who send a request;',
                'grounds: your consent (Article 6(1)(1) of the Law) and, for a booking, steps taken at your request to enter into a contract (Article 6(1)(5));',
                'kept: while the request is considered and carried out, and no longer than 1 year from its receipt.',
              ],
            ],
          },
          {
            h: 'Job applications',
            body: [
              'Why: to consider your application and contact you.',
              [
                'data: name, phone number, preferred way of contact, the role you want and what you yourself tell us about you;',
                'whose: applicants who apply through the Site;',
                'grounds: your consent (Article 6(1)(1) of the Law);',
                'kept: while the application is considered, and no longer than 6 months from its receipt.',
              ],
            ],
          },
          {
            h: 'Yandex Metrica',
            body: [
              'Why: to understand which pages are viewed and which buttons are pressed, and make the Site easier to use. Only if you pressed “Accept” in the cookie notice.',
              [
                'data: Yandex Metrica cookies and identifiers, IP address, browser and device information, the addresses of pages viewed, actions on the Site (clicks, follow-throughs), referral source, date and time;',
                'whose: visitors to the Site who have consented;',
                'grounds: your consent (Article 6(1)(1) of the Law), which you can withdraw in one click in the [cookie settings](#cookie-settings);',
                'kept: until you withdraw consent; Metrica’s cookies stay in your browser for no longer than 1 year.',
              ],
            ],
          },
          {
            h: 'Running and protecting the Site',
            body: [
              'Why: to protect the Site’s forms from abuse.',
              [
                'data: IP address, only in encrypted form (as a hash), and the time a form was sent;',
                'whose: visitors to the Site who send forms;',
                'grounds: the Operator’s legitimate interest in protecting the Site, without infringing your rights (Article 6(1)(7) of the Law);',
                'kept: no longer than 24 hours.',
              ],
              'The Site also counts page views and taps on its buttons (booking, call, messengers, directions) without cookies: the page, the language, the site you came from and the type of device. This cannot identify you and is not personal data.',
              'We do not process special categories of personal data (such as health or beliefs) or biometric data. Please do not include such information in requests.',
              'The Site is for adults only. We do not knowingly process data of persons under 18; if we learn we have received such data, we destroy it.',
            ],
          },
          {
            h: 'How we process data',
            body: [
              'Actions performed: collection, recording, systematisation, accumulation, storage, clarification (updating, changing), retrieval, use, transfer (provision, access), blocking, deletion and destruction. Processing is mixed: both automated and manual.',
              'Recording, systematisation, accumulation, storage, clarification and retrieval of the personal data of citizens of the Russian Federation use databases located in the Russian Federation (Article 18(5) of the Law).',
              'A request is seen only by the club’s managers who need it to answer. To reach them quickly, it is forwarded to the managers’ work chat in the Telegram messenger. Telegram’s servers, and the servers that relay the request, are outside the Russian Federation, so this is a cross-border transfer: we carry it out under Article 12 of the Law and transfer only what is needed to answer the request.',
              'Requests are stored and handled in our CRM system, Bitrix24, provided by 1C-Bitrix LLC (INN 7717586110, 2 Entuziastov Boulevard, Moscow 109544), which processes the data on servers in Russia, on our behalf and under its own [privacy policy](https://bitrix24.ru/about/privacy.php).',
              'Yandex Metrica data is processed by Yandex LLC (INN 7736207543, 16 Lva Tolstogo Street, Moscow 119021) on servers in Russia, on our behalf and under its own [privacy policy](https://yandex.com/legal/confidential/).',
              'There are no other recipients: we do not sell your data or pass it on for advertising. Data is disclosed to public authorities only where the law expressly requires it.',
              'No decisions with legal effects for you are made solely by automated processing.',
            ],
          },
          {
            h: 'Protecting data',
            body: [
              'We take legal, organisational and technical measures to protect data from unlawful access, alteration, disclosure and destruction (Articles 18.1 and 19 of the Law), including:',
              [
                'data travels only over a secure connection (HTTPS);',
                'requests awaiting delivery are stored in a closed part of the server and deleted once delivered;',
                'only staff who need requests for their work have access to them;',
                'a person responsible for organising personal data processing has been appointed;',
                'the rate at which forms can be sent is limited, to protect them from abuse.',
              ],
            ],
          },
          {
            h: 'Your rights',
            body: [
              'You have the right to:',
              [
                'obtain information about the processing of your personal data;',
                'require us to clarify, block or destroy data that is incomplete, outdated, inaccurate, unlawfully obtained or not needed for the stated purpose;',
                'withdraw your consent to processing at any time;',
                'appeal against our actions to Roskomnadzor (the Russian data protection authority) or in court.',
              ],
              `Send requests to ${mail} or by post to: ${addr}. Say how to reach you and what data you sent (for example, the phone number in your request). We reply within 10 working days of receipt; this may be extended by up to 5 working days, in which case we will tell you why.`,
            ],
          },
          {
            h: 'When data is destroyed',
            body: [
              'Data is destroyed within 30 days after the purpose of processing is achieved, the period stated above expires, or you withdraw consent, unless there is another lawful ground to continue processing (Article 21 of the Law). Destruction is documented in the manner set by Roskomnadzor.',
            ],
          },
          {
            h: 'Cookies',
            body: [
              `Which cookies the Site uses and how to refuse them is set out in the [cookie policy](${p('cookies')}).`,
            ],
          },
          {
            h: 'Changes and contacts',
            body: [
              'We may update this policy; a new version applies from its publication on this page. The date of the current version is shown under the page’s name.',
              `Operator: ${op}, INN ${inn}, OGRN ${ogrn}, address: ${addr}, e-mail: ${mail}.`,
            ],
          },
        ],
      };
    if (k === 'cookies')
      return {
        title: 'Cookie policy',
        description: 'Which cookies and browser storage the HOTLAND site uses, why, for how long, and how to opt out.',
        parts: [
          {
            h: 'What cookies are',
            body: [
              'Cookies are small files a site saves in your browser; the browser’s local storage works the same way. They help a site work and, with your consent, show how it is used.',
              ruNote,
            ],
          },
          {
            h: 'Necessary',
            body: [
              'The Site saves these itself, only in your browser, and sends them nowhere. They cannot identify you, so they need no consent. You can delete them in your browser’s settings, but the Site will then ask about your age and cookies again.',
              [
                'your 18+ confirmation, in this tab only, for half an hour after the last page you opened;',
                'your answer in the cookie notice, for 1 year;',
                'the language you chose and small display settings (such as not repeating the opening on every visit), until you delete them.',
              ],
            ],
          },
          {
            h: 'Analytics, only with your consent',
            body: [
              'Yandex Metrica (Yandex LLC) shows which pages are viewed and which buttons are pressed, so we can make the Site easier to use. It is switched on only if you pressed “Accept”. Metrica uses cookies, including:',
              [
                '_ym_uid, an anonymous visitor identifier, up to 1 year;',
                '_ym_d, the date of the first visit, up to 1 year;',
                '_ym_isad, an ad-blocker check, up to 2 days;',
                'Metrica’s service cookies and cookies on Yandex domains, listed in full in the [Yandex Metrica help](https://yandex.com/support/metrica/).',
              ],
              'Metrica receives browser and device information, IP address, the addresses of pages viewed and actions on them. Session recording (Webvisor) is not used.',
            ],
          },
          {
            h: 'Bitrix24',
            body: [
              'Requests from the Site go to the club’s Bitrix24 CRM straight from the Site’s server, so Bitrix24 loads no scripts and sets no cookies in your browser. Apart from Yandex Metrica, the Site uses no third-party cookies.',
            ],
          },
          {
            h: 'How to opt out or change your mind',
            body: [
              'Open the [cookie settings](#cookie-settings) (linked at the foot of every page) and choose “Necessary only”: Metrica is switched off, and its cookies and the data it keeps in your browser are deleted. You can give consent again there too.',
              'You can also delete or block cookies in your browser’s settings.',
              'Your answer is kept for 1 year, after which the Site asks again.',
            ],
          },
          {
            h: 'Contact',
            body: [
              `Questions about cookies and personal data: ${mail}. How we process personal data is set out in the [privacy policy](${p('privacy')}).`,
            ],
          },
        ],
      };
    if (k === 'terms')
      return {
        title: 'Terms of use',
        description:
          'The terms of use of the HOTLAND website: 18+ only, requests and bookings, the club’s rules, rights in the site’s content.',
        parts: [
          {
            h: 'General provisions',
            body: [
              `These terms govern the use of the HOTLAND website (the “Site”), run by ${op} (INN ${inn}, OGRN ${ogrn}), the “Club” or “we”.`,
              'By using the Site you confirm that you have read these terms and accept them. If you do not agree with them, please do not use the Site.',
              ruNote,
            ],
          },
          {
            h: 'Adults only',
            body: [
              'The Site and the HOTLAND club are for persons aged 18 and over only (18+ content). By entering the Site you confirm that you are 18 or over.',
            ],
          },
          {
            h: 'Information on the Site',
            body: [
              'Information on the Site about the programme, menu, prices, membership and rooms is for information only, may change, and is not a public offer (Article 437 of the Civil Code of the Russian Federation). The club’s manager confirms the current terms.',
              'Photographs and images convey the club’s atmosphere and may differ from reality in detail.',
            ],
          },
          {
            h: 'Requests and bookings',
            body: [
              'A request on the Site asks us to contact you; it is not a booking. A booking stands once the club’s manager has confirmed it to you by phone or in a messenger.',
              'The booking’s terms (a deposit or minimum spend, how long the table is held, cancellation) are given by the manager before confirmation.',
              'We may decline a booking, for example if there are no places at the chosen time.',
              'Use your own details in a request. If you give another person’s details, you confirm that they agree to their transfer and processing.',
            ],
          },
          {
            h: 'Visiting the club',
            body: [
              'Entry is for persons aged 18 and over only, with an identity document.',
              `The club’s [house rules](${p('about')}#rules) apply: phones stay at the door in a sealed pouch, photos and video are not allowed, and there is a dress code.`,
              'The club may refuse entry to, or ask to leave, a guest who is under 18, has no identity document, is heavily intoxicated, or breaks the house rules or public order.',
            ],
          },
          {
            h: 'Rights in the Site’s content',
            body: [
              'The Site’s texts, photographs, video, graphics, logo and design belong to the Club or are used with the right holders’ permission, and are protected by law (Part Four of the Civil Code of the Russian Federation). They may not be copied, distributed or used without the Club’s written permission.',
            ],
          },
          {
            h: 'What not to do on the Site',
            body: [
              [
                'send false requests, spam, or messages in someone else’s name;',
                'interfere with the Site, get round its protection, or scrape it automatically;',
                'use the Site for anything that breaks the law or infringes others’ rights.',
              ],
            ],
          },
          {
            h: 'Liability',
            body: [
              'The Site is provided “as is”. We try to keep it running and its information accurate, but do not guarantee this and are not liable for the Site being temporarily unavailable.',
              'The Site links to third-party services (messengers and maps). We are not responsible for how they work or how they process data.',
              'Liability is limited to the extent the law allows; this does not limit your rights as a consumer.',
            ],
          },
          {
            h: 'Personal data',
            body: [
              `How we process personal data is set out in the [privacy policy](${p('privacy')}) and the [cookie policy](${p('cookies')}). Consent to processing the data sent through forms is a separate document: the [consent to the processing of personal data](${p('consent')}).`,
            ],
          },
          {
            h: 'Changes, law and disputes',
            body: [
              'We may change these terms; a new version applies from its publication on this page.',
              'These terms are governed by the law of the Russian Federation. Disputes are settled by negotiation or, failing that, in court as provided by the law of the Russian Federation.',
              `Contact: ${mail}.`,
            ],
          },
        ],
      };
    return {
      title: 'Consent to the processing of personal data',
      description:
        'The consent to processing personal data given by sending a form on the HOTLAND site: to whom, what data, why, for how long, and how to withdraw it.',
      parts: [
        {
          h: 'To whom',
          body: [
            `By ticking “I agree to the processing of my personal data” in a form on the HOTLAND site and sending the form, I freely, of my own will and in my own interest give ${who}, the “Operator”, my consent to the processing of my personal data on the terms below (Article 9 of Federal Law No. 152-FZ of 27 July 2006 “On Personal Data”, the “Law”).`,
            ruNote,
          ],
        },
        {
          h: 'Purpose',
          body: [
            'To consider and carry out my request (a booking, a call-back, an answer to a question, or a job application) and to contact me about it.',
          ],
        },
        {
          h: 'What data',
          body: [
            'Name; phone number; preferred way of contact; what I put in the form: date and time of the visit, number of guests, occasion, wishes, the text of a question and, for an application, the role I want and what I tell about myself.',
          ],
        },
        {
          h: 'What actions',
          body: [
            'Collection, recording, systematisation, accumulation, storage, clarification (updating, changing), retrieval, use, transfer (provision, access), blocking, deletion and destruction, both automated and manual.',
            'I agree that, to reach the Operator’s managers, my request is passed to the Telegram messenger, whose servers are outside the Russian Federation (a cross-border transfer, Article 12 of the Law).',
            'I agree that the Operator may entrust the processing to 1C-Bitrix LLC (INN 7717586110, address: premises 8-19, floor 13, 2 Entuziastov Boulevard, Moscow 109544), which provides the Operator’s CRM system, Bitrix24; the data is kept on servers in Russia.',
          ],
        },
        {
          h: 'Term and withdrawal',
          body: [
            'The consent is valid until the purpose of processing is achieved, and no longer than 1 year (6 months for a job application) from the date the form was sent.',
            `I may withdraw consent at any time by writing to ${mail} or to: ${addr}. After withdrawal the Operator stops processing and destroys the data within 30 days, unless there is another lawful ground for processing (Article 21(5) of the Law).`,
            `How the Operator processes data and what my rights are is set out in the [privacy policy](${p('privacy')}).`,
          ],
        },
      ],
    };
  }

  function zh(k: LegalKey): LegalDoc {
    const who = `${op}（纳税人识别号INN ${inn}，国家注册号OGRN ${ogrn}，注册地址：${addr}）`;
    const ruNote = '本中文版本仅为方便阅读而提供；以俄文版本为准。';
    if (k === 'privacy')
      return {
        title: '隐私政策',
        description:
          'HOTLAND如何处理和保护网站访客的个人数据：哪些数据、为何处理、依据什么、保存多久，以及如何撤回同意。',
        parts: [
          {
            h: '总则',
            body: [
              `本政策规定${who}（以下称“运营方”或“我们”）如何处理和保护HOTLAND网站（以下称“本网站”）访客的个人数据。`,
              '本政策依据2006年7月27日第152-FZ号联邦法律《关于个人数据》（以下称“该法”）制定，并在本网站公开发布（该法第18.1条第2款）。',
              '我们合法、公正地处理个人数据，仅用于下文所列目的，且仅限于实现这些目的所需的范围。',
              ruNote,
            ],
          },
          {
            h: '请求：预订、回电、咨询',
            body: [
              '目的：回复您的请求，并就此与您联系。',
              [
                '数据：姓名、电话号码、偏好的联系方式，以及您本人在请求中填写的内容（到访日期和时间、宾客人数、场合、愿望、问题内容）；',
                '数据主体：通过本网站发送请求的访客；',
                '依据：您的同意（该法第6条第1款第1项），以及就预订而言，应您的要求为订立合同而采取的步骤（第6条第1款第5项）；',
                '保存期限：在审议和处理请求期间，自收到请求之日起不超过1年。',
              ],
            ],
          },
          {
            h: '求职申请',
            body: [
              '目的：审议您的申请并与您联系。',
              [
                '数据：姓名、电话号码、偏好的联系方式、您希望应聘的岗位，以及您本人提供的个人介绍；',
                '数据主体：通过本网站提交申请的求职者；',
                '依据：您的同意（该法第6条第1款第1项）；',
                '保存期限：在审议申请期间，自收到申请之日起不超过6个月。',
              ],
            ],
          },
          {
            h: 'Yandex Metrica',
            body: [
              '目的：了解哪些页面被浏览、哪些按钮被点击，从而让本网站更易于使用。仅在您于Cookie提示中点击“接受”后启用。',
              [
                '数据：Yandex Metrica的Cookie和标识符、IP地址、浏览器和设备信息、所浏览页面的地址、在本网站上的操作（点击、跳转）、来源网站、日期和时间；',
                '数据主体：已表示同意的本网站访客；',
                '依据：您的同意（该法第6条第1款第1项），您可在[Cookie设置](#cookie-settings)中一键撤回；',
                '保存期限：直至您撤回同意；Metrica的Cookie在您的浏览器中保存不超过1年。',
              ],
            ],
          },
          {
            h: '网站运行与保护',
            body: [
              '目的：保护本网站的表单免遭滥用。',
              [
                '数据：仅以加密形式（哈希值）保存的IP地址，以及表单的发送时间；',
                '数据主体：发送表单的本网站访客；',
                '依据：运营方保护本网站的合法利益，且不侵犯您的权利（该法第6条第1款第7项）；',
                '保存期限：不超过24小时。',
              ],
              '本网站还会在不使用Cookie的情况下统计页面浏览量和按钮点击次数（预订、电话、即时通讯、路线）：页面、语言、来源网站和设备类型。这些信息无法识别您的身份，不属于个人数据。',
              '我们不处理特殊类别的个人数据（如健康状况或信仰）或生物识别数据。请勿在请求中填写此类信息。',
              '本网站仅面向成年人。我们不会在知情的情况下处理未满18岁者的数据；如发现收到此类数据，我们将予以销毁。',
            ],
          },
          {
            h: '我们如何处理数据',
            body: [
              '所执行的操作：收集、记录、系统化、积累、存储、更正（更新、变更）、提取、使用、传输（提供、访问）、封存、删除和销毁。处理方式为混合式：既有自动化处理，也有人工处理。',
              '对俄罗斯联邦公民个人数据的记录、系统化、积累、存储、更正和提取，均使用位于俄罗斯联邦境内的数据库（该法第18条第5款）。',
              '只有需要回复请求的俱乐部经理才能看到请求。为及时送达，请求会被转发至经理们在Telegram即时通讯软件中的工作群。Telegram的服务器以及中转请求的服务器位于俄罗斯联邦境外，因此这属于跨境传输：我们依据该法第12条进行此项传输，且仅传输回复请求所需的内容。',
              '请求在我们的CRM系统Bitrix24中存储和处理。该系统由1C-Bitrix有限责任公司（INN 7717586110，地址：2 Entuziastov Boulevard, Moscow 109544）提供，该公司代表我们、依据其自身的[隐私政策](https://bitrix24.ru/about/privacy.php)在俄罗斯境内的服务器上处理数据。',
              'Yandex Metrica的数据由Yandex有限责任公司（INN 7736207543，地址：16 Lva Tolstogo Street, Moscow 119021）代表我们、依据其自身的[隐私政策](https://yandex.com/legal/confidential/)在俄罗斯境内的服务器上处理。',
              '除此之外没有其他接收方：我们不出售您的数据，也不将其转交用于广告。仅在法律明确要求时，才会向国家机关披露数据。',
              '不会仅凭自动化处理作出对您产生法律效力的决定。',
            ],
          },
          {
            h: '数据保护',
            body: [
              '我们采取法律、组织和技术措施，保护数据免遭非法访问、篡改、泄露和销毁（该法第18.1条和第19条），包括：',
              [
                '数据仅通过安全连接（HTTPS）传输；',
                '等待送达的请求存储在服务器的封闭区域，送达后即删除；',
                '只有工作中需要请求的员工才能访问请求；',
                '已指定负责组织个人数据处理的人员；',
                '限制表单的发送频率，以防滥用。',
              ],
            ],
          },
          {
            h: '您的权利',
            body: [
              '您有权：',
              [
                '获取有关处理您个人数据的信息；',
                '要求我们更正、封存或销毁不完整、过时、不准确、非法获取或对所述目的并非必要的数据；',
                '随时撤回您对数据处理的同意；',
                '就我们的行为向Roskomnadzor（俄罗斯数据保护监管机构）或法院提出申诉。',
              ],
              `请将请求发送至${mail}，或邮寄至：${addr}。请注明如何联系您以及您发送过哪些数据（例如您在请求中填写的电话号码）。我们将在收到请求后10个工作日内答复；该期限最多可延长5个工作日，届时我们会告知您原因。`,
            ],
          },
          {
            h: '数据何时销毁',
            body: [
              '在处理目的实现、上述期限届满或您撤回同意后30日内销毁数据，除非存在继续处理的其他合法依据（该法第21条）。销毁按Roskomnadzor规定的程序记录在案。',
            ],
          },
          { h: 'Cookie', body: [`本网站使用哪些Cookie以及如何拒绝，详见[Cookie政策](${p('cookies')})。`] },
          {
            h: '变更与联系方式',
            body: [
              '我们可能更新本政策；新版本自在本页面发布之日起适用。现行版本的日期显示在页面名称下方。',
              `运营方：${op}，INN ${inn}，OGRN ${ogrn}，地址：${addr}，电子邮箱：${mail}。`,
            ],
          },
        ],
      };
    if (k === 'cookies')
      return {
        title: 'Cookie政策',
        description: 'HOTLAND网站使用哪些Cookie和浏览器存储、用途、保存多久，以及如何拒绝。',
        parts: [
          {
            h: '什么是Cookie',
            body: [
              'Cookie是网站保存在您浏览器中的小文件；浏览器的本地存储也以同样方式工作。它们帮助网站正常运行，并在您同意的情况下显示网站的使用情况。',
              ruNote,
            ],
          },
          {
            h: '必要Cookie',
            body: [
              '这些由本网站自行保存，仅存于您的浏览器中，不会发送到任何地方。它们无法识别您的身份，因此无需征得同意。您可以在浏览器设置中删除它们，但之后本网站会再次询问您的年龄和Cookie选择。',
              [
                '您的18+确认，仅在当前标签页中有效，最后一次打开页面半小时后失效；',
                '您在Cookie提示中的选择，保存1年；',
                '您选择的语言和一些小的显示设置（例如不在每次访问时重复播放开场），直至您删除。',
              ],
            ],
          },
          {
            h: '分析Cookie，仅在您同意时使用',
            body: [
              'Yandex Metrica（Yandex有限责任公司）显示哪些页面被浏览、哪些按钮被点击，以便我们让本网站更易于使用。仅在您点击“接受”后启用。Metrica使用Cookie，包括：',
              [
                '_ym_uid，匿名访客标识符，最长1年；',
                '_ym_d，首次访问日期，最长1年；',
                '_ym_isad，广告拦截检测，最长2天；',
                'Metrica的服务Cookie以及Yandex域名上的Cookie，完整列表见[Yandex Metrica帮助](https://yandex.com/support/metrica/)。',
              ],
              'Metrica会接收浏览器和设备信息、IP地址、所浏览页面的地址及在页面上的操作。不使用会话录制（Webvisor）。',
            ],
          },
          {
            h: 'Bitrix24',
            body: [
              '本网站的请求直接从网站服务器发送至俱乐部的Bitrix24 CRM，因此Bitrix24不会在您的浏览器中加载任何脚本或设置任何Cookie。除Yandex Metrica外，本网站不使用任何第三方Cookie。',
            ],
          },
          {
            h: '如何拒绝或改变主意',
            body: [
              '打开[Cookie设置](#cookie-settings)（每个页面底部均有链接），选择“仅必要Cookie”：Metrica将被关闭，其Cookie及其在浏览器中保存的数据将被删除。您也可以在那里重新表示同意。',
              '您也可以在浏览器设置中删除或屏蔽Cookie。',
              '您的选择保存1年，之后本网站会再次询问。',
            ],
          },
          {
            h: '联系方式',
            body: [`有关Cookie和个人数据的问题：${mail}。我们如何处理个人数据，详见[隐私政策](${p('privacy')})。`],
          },
        ],
      };
    if (k === 'terms')
      return {
        title: '使用条款',
        description: 'HOTLAND网站使用条款：仅限18岁以上、请求与预订、俱乐部规则、网站内容的权利。',
        parts: [
          {
            h: '总则',
            body: [
              `本条款规范HOTLAND网站（以下称“本网站”）的使用。本网站由${op}（INN ${inn}，OGRN ${ogrn}）运营，以下称“俱乐部”或“我们”。`,
              '使用本网站即表示您确认已阅读并接受本条款。如您不同意，请勿使用本网站。',
              ruNote,
            ],
          },
          {
            h: '仅限成年人',
            body: ['本网站和HOTLAND俱乐部仅面向年满18岁的人士（18+内容）。进入本网站即表示您确认已年满18岁。'],
          },
          {
            h: '网站上的信息',
            body: [
              '本网站上有关节目、菜单、价格、会员和包间的信息仅供参考，可能变更，不构成公开要约（《俄罗斯联邦民法典》第437条）。现行条件以俱乐部经理的确认为准。',
              '照片和图像传达俱乐部的氛围，细节可能与实际有所不同。',
            ],
          },
          {
            h: '请求与预订',
            body: [
              '在本网站提交的请求是请我们与您联系，并非预订。俱乐部经理通过电话或即时通讯软件向您确认后，预订方才成立。',
              '预订条件（定金或最低消费、桌位保留时长、取消规则）由经理在确认前告知。',
              '我们可能拒绝预订，例如所选时间没有空位。',
              '请在请求中使用您本人的信息。如您提供他人的信息，即表示您确认对方同意其信息被传输和处理。',
            ],
          },
          {
            h: '到访俱乐部',
            body: [
              '仅限年满18岁并持有身份证件的人士入场。',
              `俱乐部的[会所规则](${p('about')}#rules)适用：手机在门口装入密封袋保管，禁止拍照和录像，并有着装要求。`,
              '对于未满18岁、未携带身份证件、严重醉酒或违反会所规则或公共秩序的宾客，俱乐部可拒绝其入场或请其离开。',
            ],
          },
          {
            h: '网站内容的权利',
            body: [
              '本网站的文字、照片、视频、图形、标志和设计归俱乐部所有，或经权利人许可使用，受法律保护（《俄罗斯联邦民法典》第四部分）。未经俱乐部书面许可，不得复制、传播或使用。',
            ],
          },
          {
            h: '禁止在本网站上的行为',
            body: [
              [
                '发送虚假请求、垃圾信息或以他人名义发送消息；',
                '干扰本网站运行、绕过其防护措施或对其进行自动抓取；',
                '将本网站用于任何违法或侵犯他人权利的用途。',
              ],
            ],
          },
          {
            h: '责任',
            body: [
              '本网站按“现状”提供。我们努力保持网站正常运行和信息准确，但不对此作出保证，也不对网站暂时无法访问承担责任。',
              '本网站包含指向第三方服务（即时通讯软件和地图）的链接。我们不对这些服务的运行方式或其数据处理方式负责。',
              '责任在法律允许的范围内受到限制；这不限制您作为消费者的权利。',
            ],
          },
          {
            h: '个人数据',
            body: [
              `我们如何处理个人数据，详见[隐私政策](${p('privacy')})和[Cookie政策](${p('cookies')})。对通过表单发送的数据进行处理的同意是一份单独的文件：[个人数据处理同意书](${p('consent')})。`,
            ],
          },
          {
            h: '变更、适用法律与争议',
            body: [
              '我们可能变更本条款；新版本自在本页面发布之日起适用。',
              '本条款受俄罗斯联邦法律管辖。争议通过协商解决；协商不成的，依照俄罗斯联邦法律规定通过法院解决。',
              `联系方式：${mail}。`,
            ],
          },
        ],
      };
    return {
      title: '个人数据处理同意书',
      description: '在HOTLAND网站发送表单时给予的个人数据处理同意：给谁、哪些数据、为何处理、期限多久，以及如何撤回。',
      parts: [
        {
          h: '同意对象',
          body: [
            `在HOTLAND网站的表单中勾选“我同意处理我的个人数据”并发送表单，即表示我自由地、出于本人意愿并为本人利益，同意${who}（以下称“运营方”）按以下条件处理我的个人数据（2006年7月27日第152-FZ号联邦法律《关于个人数据》（以下称“该法”）第9条）。`,
            ruNote,
          ],
        },
        { h: '目的', body: ['审议并处理我的请求（预订、回电、回答问题或求职申请），并就此与我联系。'] },
        {
          h: '哪些数据',
          body: [
            '姓名；电话号码；偏好的联系方式；我在表单中填写的内容：到访日期和时间、宾客人数、场合、愿望、问题内容，以及就求职申请而言，我希望应聘的岗位和我的个人介绍。',
          ],
        },
        {
          h: '哪些操作',
          body: [
            '收集、记录、系统化、积累、存储、更正（更新、变更）、提取、使用、传输（提供、访问）、封存、删除和销毁，包括自动化处理和人工处理。',
            '我同意，为送达运营方的经理，我的请求会被传至Telegram即时通讯软件，其服务器位于俄罗斯联邦境外（跨境传输，该法第12条）。',
            '我同意运营方可委托1C-Bitrix有限责任公司（INN 7717586110，地址：premises 8-19, floor 13, 2 Entuziastov Boulevard, Moscow 109544）处理数据，该公司为运营方提供CRM系统Bitrix24；数据保存在俄罗斯境内的服务器上。',
          ],
        },
        {
          h: '期限与撤回',
          body: [
            '本同意在处理目的实现前有效，自表单发送之日起不超过1年（求职申请为6个月）。',
            `我可以随时写信至${mail}或${addr}撤回同意。撤回后，运营方将停止处理，并在30日内销毁数据，除非存在其他合法处理依据（该法第21条第5款）。`,
            `运营方如何处理数据以及我享有哪些权利，详见[隐私政策](${p('privacy')})。`,
          ],
        },
      ],
    };
  }
}
