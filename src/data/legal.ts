// The legal pages ([lang]/[legal].astro), 2026-12-08: the privacy policy, the cookie policy, the terms of use and
// the consent the forms ask for (Gio: "a cookie modal, Yandex Metrica, whatever is compliant with Russian law; add a
// privacy policy and terms of use").
// Written to Russian law as it stands on that date: Federal Law 152-ФЗ «О персональных данных» with its 2025
// changes (consent to processing is a document of its own, never folded into the policy or the terms, and never
// "by continuing to use the site"), the policy published openly (art. 18.1), processing in Russia first (art. 18
// part 5), Telegram as a cross-border transfer (art. 12), and Yandex Metrica only with consent. They describe the
// site as it works: the forms' requests wait on the Russian hosting (public/api/index.php) and reach the managers'
// Telegram and the club's Bitrix24 CRM (ООО «1С-Битрикс», servers in Russia, reached from the hosting, never from the
// visitor's browser: named here on 2026-12-11, the club's wish, ahead of the link to it, which comes before launch);
// the anonymous counts (track.ts) carry nothing personal; the IP address is kept only as a hash, for a day, against
// abuse; Metrica runs with Webvisor off. Change the site, change these.
// Before launch: the operator's details in site.ts (`legal`), read through by the club's lawyer; the club itself
// files Roskomnadzor's notices (of processing, and of the cross-border transfer to Telegram).
// The Russian text is the one that counts; the English says so.
// Each part: a heading and its blocks (a string is a paragraph, an array a list). [words](href) is a link.
import type { Lang } from './i18n';
import { site } from './site';

export type Block = string | readonly string[];
export interface Part { h: string; body: readonly Block[] }
export interface LegalDoc { title: string; description: string; parts: readonly Part[] }
export const LEGAL = ['privacy', 'cookies', 'terms', 'consent'] as const;
export type LegalKey = (typeof LEGAL)[number];

export function legalDoc(key: LegalKey, lang: Lang): LegalDoc {
  const op = site.legal.name[lang], inn = site.legal.inn, ogrn = site.legal.ogrn, addr = site.legal.address[lang], mail = site.email;
  const p = (s: string) => `/${lang}/${s}/`;
  return lang === 'ru' ? ru(key) : en(key);

  function ru(k: LegalKey): LegalDoc {
    const who = `${op} (ИНН ${inn}, ОГРН ${ogrn}, адрес: ${addr})`;
    if (k === 'privacy') return {
      title: 'Политика конфиденциальности',
      description: 'Как HOTLAND обрабатывает и защищает персональные данные посетителей сайта: какие данные, зачем, на каком основании, как долго и как отозвать согласие.',
      parts: [
        { h: 'Общие положения', body: [
          `Эта политика определяет, как ${who}, далее — «Оператор» или «мы», обрабатывает и защищает персональные данные посетителей сайта HOTLAND (далее — «Сайт»).`,
          'Политика составлена в соответствии с Федеральным законом от 27.07.2006 № 152-ФЗ «О персональных данных» (далее — «Закон») и опубликована на Сайте в свободном доступе (ч. 2 ст. 18.1 Закона).',
          'Мы обрабатываем персональные данные законно и справедливо, только для целей, названных ниже, и только в том объёме, который для них нужен.',
        ] },
        { h: 'Заявки: бронь, обратный звонок, вопрос', body: [
          'Зачем: чтобы ответить на вашу заявку и связаться с вами по ней.',
          [
            'данные: имя, номер телефона, удобный способ связи и то, что вы сами указали в заявке (дата и время визита, число гостей, повод, пожелания, текст вопроса);',
            'чьи: посетителей Сайта, отправивших заявку;',
            'основание: ваше согласие (п. 1 ч. 1 ст. 6 Закона), а для брони также действия по заключению договора по вашей инициативе (п. 5 ч. 1 ст. 6 Закона);',
            'срок: пока заявка рассматривается и исполняется, но не дольше 1 года с даты её получения.',
          ],
        ] },
        { h: 'Отклики на вакансии', body: [
          'Зачем: чтобы рассмотреть ваш отклик и связаться с вами.',
          [
            'данные: имя, номер телефона, удобный способ связи, желаемая роль и то, что вы сами рассказали о себе;',
            'чьи: соискателей, отправивших отклик через Сайт;',
            'основание: ваше согласие (п. 1 ч. 1 ст. 6 Закона);',
            'срок: пока отклик рассматривается, но не дольше 6 месяцев с даты его получения.',
          ],
        ] },
        { h: 'Яндекс Метрика', body: [
          'Зачем: чтобы понимать, какие страницы смотрят и какие кнопки нажимают, и делать Сайт удобнее. Только если вы нажали «Принять» в окне cookie.',
          [
            'данные: файлы cookie и идентификаторы Яндекс Метрики, IP-адрес, сведения о браузере и устройстве, адреса просмотренных страниц, действия на Сайте (переходы, нажатия), источник перехода, дата и время;',
            'чьи: посетителей Сайта, давших согласие;',
            `основание: ваше согласие (п. 1 ч. 1 ст. 6 Закона); отозвать его можно в один клик в [настройках cookie](#cookie-settings);`,
            'срок: до отзыва согласия; cookie Метрики хранятся в вашем браузере не дольше 1 года.',
          ],
        ] },
        { h: 'Работа и безопасность Сайта', body: [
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
        ] },
        { h: 'Как мы обрабатываем данные', body: [
          'С данными совершаются действия: сбор, запись, систематизация, накопление, хранение, уточнение (обновление, изменение), извлечение, использование, передача (предоставление, доступ), блокирование, удаление, уничтожение. Обработка смешанная: с использованием средств автоматизации и без них.',
          'Запись, систематизация, накопление, хранение, уточнение и извлечение персональных данных граждан Российской Федерации ведутся с использованием баз данных, находящихся на территории Российской Федерации (ч. 5 ст. 18 Закона).',
          'Заявку видят только менеджеры клуба, которым она нужна для ответа. Чтобы она дошла до них быстро, она пересылается в рабочий чат менеджеров в мессенджере Telegram. Серверы Telegram и серверы, через которые идёт пересылка, находятся за пределами Российской Федерации, поэтому это трансграничная передача: мы осуществляем её в порядке ст. 12 Закона и передаём только то, что нужно для ответа на заявку.',
          'Заявки хранятся и обрабатываются в нашей CRM-системе «Битрикс24». Её предоставляет ООО «1С-Битрикс» (ИНН 7717586110, 109544, г. Москва, б-р Энтузиастов, д. 2), которое обрабатывает данные на серверах в России, по нашему поручению и в соответствии со своей [политикой обработки персональных данных](https://bitrix24.ru/about/privacy.php).',
          'Данные Яндекс Метрики обрабатывает ООО «ЯНДЕКС» (ИНН 7736207543, 119021, г. Москва, ул. Льва Толстого, д. 16) на серверах в России, по нашему поручению и в соответствии со своей [политикой конфиденциальности](https://yandex.ru/legal/confidential/).',
          'Других получателей нет: мы не продаём ваши данные и не передаём их для рекламы. Государственным органам данные предоставляются только в случаях, прямо предусмотренных законом.',
          'Решения, порождающие для вас юридические последствия, не принимаются на основании исключительно автоматизированной обработки.',
        ] },
        { h: 'Защита данных', body: [
          'Мы принимаем правовые, организационные и технические меры, чтобы защитить данные от неправомерного доступа, изменения, распространения и уничтожения (ст. 18.1 и 19 Закона), в том числе:',
          [
            'данные передаются только по защищённому соединению (HTTPS);',
            'заявки, ожидающие доставки, хранятся в закрытом разделе сервера и удаляются после доставки;',
            'доступ к заявкам есть только у сотрудников, которым он нужен для работы;',
            'назначено лицо, ответственное за организацию обработки персональных данных;',
            'частота отправки форм ограничена, чтобы защитить их от злоупотреблений.',
          ],
        ] },
        { h: 'Ваши права', body: [
          'Вы вправе:',
          [
            'получить сведения об обработке ваших персональных данных;',
            'потребовать уточнить, заблокировать или уничтожить данные, если они неполные, устаревшие, неточные, незаконно получены или не нужны для заявленной цели;',
            'в любой момент отозвать согласие на обработку;',
            'обжаловать наши действия в Роскомнадзоре или в суде.',
          ],
          `Запрос направьте на ${mail} или письмом по адресу: ${addr}. Укажите, как с вами связаться и какие данные вы отправляли (например, номер телефона из заявки). Мы ответим в течение 10 рабочих дней с даты получения запроса; этот срок может быть продлён не более чем на 5 рабочих дней, о чём мы сообщим с указанием причин.`,
        ] },
        { h: 'Когда данные уничтожаются', body: [
          'Данные уничтожаются в течение 30 дней после того, как достигнута цель обработки, истёк срок, указанный выше, или вы отозвали согласие, если нет иного законного основания продолжать обработку (ст. 21 Закона). Уничтожение подтверждается в порядке, установленном Роскомнадзором.',
        ] },
        { h: 'Cookie', body: [
          `Какие cookie использует Сайт и как от них отказаться, описано в [политике cookie](${p('cookies')}).`,
        ] },
        { h: 'Изменения и контакты', body: [
          'Мы можем обновлять эту политику; новая редакция действует с момента публикации на этой странице. Дата редакции указана под названием страницы.',
          `Оператор: ${op}, ИНН ${inn}, ОГРН ${ogrn}, адрес: ${addr}, электронная почта: ${mail}.`,
        ] },
      ],
    };
    if (k === 'cookies') return {
      title: 'Политика cookie',
      description: 'Какие cookie и данные в браузере использует сайт HOTLAND, зачем, как долго они хранятся и как отказаться.',
      parts: [
        { h: 'Что такое cookie', body: [
          'Cookie — небольшие файлы, которые сайт сохраняет в вашем браузере; так же работает и локальное хранилище браузера. Они помогают сайту работать, а с вашего согласия — понимать, как им пользуются.',
        ] },
        { h: 'Необходимые', body: [
          'Их сохраняет сам Сайт, только в вашем браузере, и никуда не передаёт. По ним нельзя определить, кто вы, поэтому согласия они не требуют. Удалить их можно в настройках браузера, но тогда Сайт будет снова спрашивать о возрасте и выборе cookie.',
          [
            'подтверждение возраста 18+ — пока открыт браузер;',
            'ваш ответ в окне cookie — 1 год;',
            'выбранный язык и мелкие настройки показа (например, чтобы вступление не повторялось при каждом визите) — пока вы их не удалите.',
          ],
        ] },
        { h: 'Аналитические — только с вашего согласия', body: [
          'Яндекс Метрика (ООО «ЯНДЕКС») помогает понять, какие страницы смотрят и какие кнопки нажимают, чтобы делать Сайт удобнее. Она подключается, только если вы нажали «Принять». Метрика использует cookie, в том числе:',
          [
            '_ym_uid — анонимный идентификатор посетителя, до 1 года;',
            '_ym_d — дата первого визита, до 1 года;',
            '_ym_isad — проверка блокировщика рекламы, до 2 суток;',
            'служебные cookie Метрики и cookie на доменах Яндекса — их полный список приведён в [справке Яндекс Метрики](https://yandex.ru/support/metrica/).',
          ],
          'Метрика получает сведения о браузере и устройстве, IP-адрес, адреса просмотренных страниц и действия на них. Запись сеансов (Вебвизор) не используется.',
        ] },
        { h: 'Битрикс24', body: [
          'Заявки с Сайта попадают в CRM-систему клуба «Битрикс24» напрямую с его сервера, поэтому Битрикс24 не загружает в вашем браузере ни скриптов, ни cookie. Других сторонних cookie, кроме Яндекс Метрики, на Сайте нет.',
        ] },
        { h: 'Как отказаться или передумать', body: [
          'Откройте [настройки cookie](#cookie-settings) (ссылка есть внизу каждой страницы) и выберите «Только необходимые»: Метрика отключится, а её cookie будут удалены. Там же можно снова дать согласие.',
          'Можно также удалить или заблокировать cookie в настройках браузера.',
          'Ваш ответ хранится 1 год, после чего Сайт спросит снова.',
        ] },
        { h: 'Контакты', body: [
          `Вопросы о cookie и персональных данных присылайте на ${mail}. Как мы обрабатываем персональные данные, описано в [политике конфиденциальности](${p('privacy')}).`,
        ] },
      ],
    };
    if (k === 'terms') return {
      title: 'Пользовательское соглашение',
      description: 'Условия использования сайта HOTLAND: возраст 18+, заявки и бронирование, правила клуба, права на материалы сайта.',
      parts: [
        { h: 'Общие положения', body: [
          `Это соглашение определяет условия использования сайта HOTLAND (далее — «Сайт»). Сайтом управляет ${op} (ИНН ${inn}, ОГРН ${ogrn}), далее — «Клуб» или «мы».`,
          'Пользуясь Сайтом, вы подтверждаете, что прочитали соглашение и принимаете его условия. Если вы с ними не согласны, пожалуйста, не пользуйтесь Сайтом.',
        ] },
        { h: 'Только для совершеннолетних', body: [
          'Сайт и клуб HOTLAND предназначены только для лиц, достигших 18 лет (информационная продукция 18+). Входя на Сайт, вы подтверждаете, что вам исполнилось 18 лет.',
        ] },
        { h: 'Информация на Сайте', body: [
          'Сведения на Сайте — о программе, меню, ценах, членстве и залах — носят информационный характер, могут меняться и не являются публичной офертой (ст. 437 Гражданского кодекса РФ). Действующие условия сообщает менеджер клуба.',
          'Фотографии и изображения передают атмосферу клуба и могут отличаться от действительности в деталях.',
        ] },
        { h: 'Заявки и бронирование', body: [
          'Заявка на Сайте — это просьба связаться с вами, а не бронь. Бронь действует, когда менеджер клуба подтвердил её вам по телефону или в мессенджере.',
          'Условия брони — депозит или минимальный счёт, время, на которое держится стол, порядок отмены — менеджер сообщает до подтверждения.',
          'Мы можем отказать в брони, например если на выбранное время нет мест.',
          'В заявке указывайте свои данные. Указывая данные другого человека, вы подтверждаете, что он согласен на их передачу и обработку.',
        ] },
        { h: 'Посещение клуба', body: [
          'Вход — только с 18 лет и по документу, удостоверяющему личность.',
          `В клубе действуют [правила дома](${p('about')}#rules): телефон остаётся у входа в запечатанном чехле, фото- и видеосъёмка запрещены, действует дресс-код.`,
          'Клуб вправе не пустить или попросить покинуть клуб гостя, который младше 18 лет, не предъявил документ, находится в состоянии сильного опьянения, нарушает правила дома или общественный порядок.',
        ] },
        { h: 'Права на материалы Сайта', body: [
          'Тексты, фотографии, видео, графика, логотип и оформление Сайта принадлежат Клубу или используются им с разрешения правообладателей и охраняются законом (часть четвёртая Гражданского кодекса РФ). Копировать, распространять и использовать их без письменного разрешения Клуба нельзя.',
        ] },
        { h: 'Что нельзя делать на Сайте', body: [
          [
            'отправлять ложные заявки, спам и сообщения от чужого имени;',
            'вмешиваться в работу Сайта, обходить его защиту, собирать с него данные автоматически;',
            'использовать Сайт для действий, нарушающих закон или права других людей.',
          ],
        ] },
        { h: 'Ответственность', body: [
          'Сайт предоставляется «как есть». Мы стараемся, чтобы он работал без перебоев, а сведения на нём были точными, но не гарантируем этого и не отвечаем за временную недоступность Сайта.',
          'На Сайте есть ссылки на сторонние сервисы — мессенджеры и карты. Мы не отвечаем за их работу и за то, как они обрабатывают данные.',
          'Ответственность ограничена в пределах, допускаемых законом; это не ограничивает ваших прав как потребителя.',
        ] },
        { h: 'Персональные данные', body: [
          `Как мы обрабатываем персональные данные, описано в [политике конфиденциальности](${p('privacy')}) и [политике cookie](${p('cookies')}). Согласие на обработку данных из форм оформляется отдельным документом: [согласие на обработку персональных данных](${p('consent')}).`,
        ] },
        { h: 'Изменения, право и споры', body: [
          'Мы можем изменять соглашение; новая редакция действует с момента публикации на этой странице.',
          'К соглашению применяется право Российской Федерации. Споры решаются переговорами, а если договориться не удалось — в суде в порядке, установленном законодательством Российской Федерации.',
          `Связаться с нами: ${mail}.`,
        ] },
      ],
    };
    return {
      title: 'Согласие на обработку персональных данных',
      description: 'Согласие на обработку персональных данных, которое дают, отправляя форму на сайте HOTLAND: кому, какие данные, зачем, на какой срок и как его отозвать.',
      parts: [
        { h: 'Кому', body: [
          `Отмечая в форме на сайте HOTLAND поле «Даю согласие на обработку персональных данных» и отправляя форму, я свободно, своей волей и в своём интересе даю ${who}, далее — «Оператор», согласие на обработку моих персональных данных на условиях ниже (ст. 9 Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных», далее — «Закон»).`,
        ] },
        { h: 'Цель', body: [
          'Рассмотреть и исполнить мою заявку — бронь, обратный звонок, ответ на вопрос или отклик на вакансию — и связаться со мной по ней.',
        ] },
        { h: 'Какие данные', body: [
          'Имя; номер телефона; удобный способ связи; сведения, которые я указал(а) в форме: дата и время визита, число гостей, повод, пожелания, текст вопроса, а для отклика — желаемая роль и сведения о себе.',
        ] },
        { h: 'Какие действия', body: [
          'Сбор, запись, систематизация, накопление, хранение, уточнение (обновление, изменение), извлечение, использование, передача (предоставление, доступ), блокирование, удаление, уничтожение — с использованием средств автоматизации и без них.',
          'Я согласен(на), что для доставки менеджерам Оператора заявка передаётся в мессенджер Telegram, серверы которого находятся за пределами Российской Федерации (трансграничная передача, ст. 12 Закона).',
          'Я согласен(на), что Оператор может поручить обработку ООО «1С-Битрикс» (ИНН 7717586110, адрес: 109544, г. Москва, б-р Энтузиастов, д. 2, эт. 13, пом. 8-19), которое предоставляет Оператору CRM-систему «Битрикс24»; данные хранятся на серверах в России.',
        ] },
        { h: 'Срок и отзыв', body: [
          'Согласие действует до достижения цели обработки, но не дольше 1 года (для отклика на вакансию — 6 месяцев) с даты отправки формы.',
          `Я могу отозвать согласие в любой момент, написав на ${mail} или по адресу: ${addr}. После отзыва Оператор прекращает обработку и уничтожает данные в течение 30 дней, если нет иного законного основания для обработки (ч. 5 ст. 21 Закона).`,
          `Как Оператор обрабатывает данные и какие у меня права, описано в [политике конфиденциальности](${p('privacy')}).`,
        ] },
      ],
    };
  }

  function en(k: LegalKey): LegalDoc {
    const who = `${op} (INN ${inn}, OGRN ${ogrn}, registered address: ${addr})`;
    const ruNote = 'This English version is provided for convenience; the Russian version prevails.';
    if (k === 'privacy') return {
      title: 'Privacy policy',
      description: 'How HOTLAND processes and protects the personal data of its site’s visitors: what data, why, on what grounds, for how long, and how to withdraw consent.',
      parts: [
        { h: 'General provisions', body: [
          `This policy sets out how ${who}, the “Operator” or “we”, processes and protects the personal data of visitors to the HOTLAND website (the “Site”).`,
          'It follows Federal Law No. 152-FZ of 27 July 2006 “On Personal Data” (the “Law”) and is published openly on the Site (Article 18.1(2) of the Law).',
          'We process personal data lawfully and fairly, only for the purposes named below and only to the extent they require.',
          ruNote,
        ] },
        { h: 'Requests: bookings, call-backs, questions', body: [
          'Why: to answer your request and contact you about it.',
          [
            'data: name, phone number, preferred way of contact, and what you yourself put in the request (date and time of the visit, number of guests, occasion, wishes, the text of a question);',
            'whose: visitors to the Site who send a request;',
            'grounds: your consent (Article 6(1)(1) of the Law) and, for a booking, steps taken at your request to enter into a contract (Article 6(1)(5));',
            'kept: while the request is considered and carried out, and no longer than 1 year from its receipt.',
          ],
        ] },
        { h: 'Job applications', body: [
          'Why: to consider your application and contact you.',
          [
            'data: name, phone number, preferred way of contact, the role you want and what you yourself tell us about you;',
            'whose: applicants who apply through the Site;',
            'grounds: your consent (Article 6(1)(1) of the Law);',
            'kept: while the application is considered, and no longer than 6 months from its receipt.',
          ],
        ] },
        { h: 'Yandex Metrica', body: [
          'Why: to understand which pages are viewed and which buttons are pressed, and make the Site easier to use. Only if you pressed “Accept” in the cookie notice.',
          [
            'data: Yandex Metrica cookies and identifiers, IP address, browser and device information, the addresses of pages viewed, actions on the Site (clicks, follow-throughs), referral source, date and time;',
            'whose: visitors to the Site who have consented;',
            'grounds: your consent (Article 6(1)(1) of the Law), which you can withdraw in one click in the [cookie settings](#cookie-settings);',
            'kept: until you withdraw consent; Metrica’s cookies stay in your browser for no longer than 1 year.',
          ],
        ] },
        { h: 'Running and protecting the Site', body: [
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
        ] },
        { h: 'How we process data', body: [
          'Actions performed: collection, recording, systematisation, accumulation, storage, clarification (updating, changing), retrieval, use, transfer (provision, access), blocking, deletion and destruction. Processing is mixed: both automated and manual.',
          'Recording, systematisation, accumulation, storage, clarification and retrieval of the personal data of citizens of the Russian Federation use databases located in the Russian Federation (Article 18(5) of the Law).',
          'A request is seen only by the club’s managers who need it to answer. To reach them quickly, it is forwarded to the managers’ work chat in the Telegram messenger. Telegram’s servers, and the servers that relay the request, are outside the Russian Federation, so this is a cross-border transfer: we carry it out under Article 12 of the Law and transfer only what is needed to answer the request.',
          'Requests are stored and handled in our CRM system, Bitrix24, provided by 1C-Bitrix LLC (INN 7717586110, 2 Entuziastov Boulevard, Moscow 109544), which processes the data on servers in Russia, on our behalf and under its own [privacy policy](https://bitrix24.ru/about/privacy.php).',
          'Yandex Metrica data is processed by Yandex LLC (INN 7736207543, 16 Lva Tolstogo Street, Moscow 119021) on servers in Russia, on our behalf and under its own [privacy policy](https://yandex.com/legal/confidential/).',
          'There are no other recipients: we do not sell your data or pass it on for advertising. Data is disclosed to public authorities only where the law expressly requires it.',
          'No decisions with legal effects for you are made solely by automated processing.',
        ] },
        { h: 'Protecting data', body: [
          'We take legal, organisational and technical measures to protect data from unlawful access, alteration, disclosure and destruction (Articles 18.1 and 19 of the Law), including:',
          [
            'data travels only over a secure connection (HTTPS);',
            'requests awaiting delivery are stored in a closed part of the server and deleted once delivered;',
            'only staff who need requests for their work have access to them;',
            'a person responsible for organising personal data processing has been appointed;',
            'the rate at which forms can be sent is limited, to protect them from abuse.',
          ],
        ] },
        { h: 'Your rights', body: [
          'You have the right to:',
          [
            'obtain information about the processing of your personal data;',
            'require us to clarify, block or destroy data that is incomplete, outdated, inaccurate, unlawfully obtained or not needed for the stated purpose;',
            'withdraw your consent to processing at any time;',
            'appeal against our actions to Roskomnadzor (the Russian data protection authority) or in court.',
          ],
          `Send requests to ${mail} or by post to: ${addr}. Say how to reach you and what data you sent (for example, the phone number in your request). We reply within 10 working days of receipt; this may be extended by up to 5 working days, in which case we will tell you why.`,
        ] },
        { h: 'When data is destroyed', body: [
          'Data is destroyed within 30 days after the purpose of processing is achieved, the period stated above expires, or you withdraw consent, unless there is another lawful ground to continue processing (Article 21 of the Law). Destruction is documented in the manner set by Roskomnadzor.',
        ] },
        { h: 'Cookies', body: [
          `Which cookies the Site uses and how to refuse them is set out in the [cookie policy](${p('cookies')}).`,
        ] },
        { h: 'Changes and contacts', body: [
          'We may update this policy; a new version applies from its publication on this page. The date of the current version is shown under the page’s name.',
          `Operator: ${op}, INN ${inn}, OGRN ${ogrn}, address: ${addr}, e-mail: ${mail}.`,
        ] },
      ],
    };
    if (k === 'cookies') return {
      title: 'Cookie policy',
      description: 'Which cookies and browser storage the HOTLAND site uses, why, for how long, and how to opt out.',
      parts: [
        { h: 'What cookies are', body: [
          'Cookies are small files a site saves in your browser; the browser’s local storage works the same way. They help a site work and, with your consent, show how it is used.',
          ruNote,
        ] },
        { h: 'Necessary', body: [
          'The Site saves these itself, only in your browser, and sends them nowhere. They cannot identify you, so they need no consent. You can delete them in your browser’s settings, but the Site will then ask about your age and cookies again.',
          [
            'your 18+ confirmation, while the browser stays open;',
            'your answer in the cookie notice, for 1 year;',
            'the language you chose and small display settings (such as not repeating the opening on every visit), until you delete them.',
          ],
        ] },
        { h: 'Analytics, only with your consent', body: [
          'Yandex Metrica (Yandex LLC) shows which pages are viewed and which buttons are pressed, so we can make the Site easier to use. It is switched on only if you pressed “Accept”. Metrica uses cookies, including:',
          [
            '_ym_uid, an anonymous visitor identifier, up to 1 year;',
            '_ym_d, the date of the first visit, up to 1 year;',
            '_ym_isad, an ad-blocker check, up to 2 days;',
            'Metrica’s service cookies and cookies on Yandex domains, listed in full in the [Yandex Metrica help](https://yandex.com/support/metrica/).',
          ],
          'Metrica receives browser and device information, IP address, the addresses of pages viewed and actions on them. Session recording (Webvisor) is not used.',
        ] },
        { h: 'Bitrix24', body: [
          'Requests from the Site go to the club’s Bitrix24 CRM straight from the Site’s server, so Bitrix24 loads no scripts and sets no cookies in your browser. Apart from Yandex Metrica, the Site uses no third-party cookies.',
        ] },
        { h: 'How to opt out or change your mind', body: [
          'Open the [cookie settings](#cookie-settings) (linked at the foot of every page) and choose “Necessary only”: Metrica is switched off and its cookies are deleted. You can give consent again there too.',
          'You can also delete or block cookies in your browser’s settings.',
          'Your answer is kept for 1 year, after which the Site asks again.',
        ] },
        { h: 'Contact', body: [
          `Questions about cookies and personal data: ${mail}. How we process personal data is set out in the [privacy policy](${p('privacy')}).`,
        ] },
      ],
    };
    if (k === 'terms') return {
      title: 'Terms of use',
      description: 'The terms of use of the HOTLAND website: 18+ only, requests and bookings, the club’s rules, rights in the site’s content.',
      parts: [
        { h: 'General provisions', body: [
          `These terms govern the use of the HOTLAND website (the “Site”), run by ${op} (INN ${inn}, OGRN ${ogrn}), the “Club” or “we”.`,
          'By using the Site you confirm that you have read these terms and accept them. If you do not agree with them, please do not use the Site.',
          ruNote,
        ] },
        { h: 'Adults only', body: [
          'The Site and the HOTLAND club are for persons aged 18 and over only (18+ content). By entering the Site you confirm that you are 18 or over.',
        ] },
        { h: 'Information on the Site', body: [
          'Information on the Site about the programme, menu, prices, membership and rooms is for information only, may change, and is not a public offer (Article 437 of the Civil Code of the Russian Federation). The club’s manager confirms the current terms.',
          'Photographs and images convey the club’s atmosphere and may differ from reality in detail.',
        ] },
        { h: 'Requests and bookings', body: [
          'A request on the Site asks us to contact you; it is not a booking. A booking stands once the club’s manager has confirmed it to you by phone or in a messenger.',
          'The booking’s terms (a deposit or minimum spend, how long the table is held, cancellation) are given by the manager before confirmation.',
          'We may decline a booking, for example if there are no places at the chosen time.',
          'Use your own details in a request. If you give another person’s details, you confirm that they agree to their transfer and processing.',
        ] },
        { h: 'Visiting the club', body: [
          'Entry is for persons aged 18 and over only, with an identity document.',
          `The club’s [house rules](${p('about')}#rules) apply: phones stay at the door in a sealed pouch, photos and video are not allowed, and there is a dress code.`,
          'The club may refuse entry to, or ask to leave, a guest who is under 18, has no identity document, is heavily intoxicated, or breaks the house rules or public order.',
        ] },
        { h: 'Rights in the Site’s content', body: [
          'The Site’s texts, photographs, video, graphics, logo and design belong to the Club or are used with the right holders’ permission, and are protected by law (Part Four of the Civil Code of the Russian Federation). They may not be copied, distributed or used without the Club’s written permission.',
        ] },
        { h: 'What not to do on the Site', body: [
          [
            'send false requests, spam, or messages in someone else’s name;',
            'interfere with the Site, get round its protection, or scrape it automatically;',
            'use the Site for anything that breaks the law or infringes others’ rights.',
          ],
        ] },
        { h: 'Liability', body: [
          'The Site is provided “as is”. We try to keep it running and its information accurate, but do not guarantee this and are not liable for the Site being temporarily unavailable.',
          'The Site links to third-party services (messengers and maps). We are not responsible for how they work or how they process data.',
          'Liability is limited to the extent the law allows; this does not limit your rights as a consumer.',
        ] },
        { h: 'Personal data', body: [
          `How we process personal data is set out in the [privacy policy](${p('privacy')}) and the [cookie policy](${p('cookies')}). Consent to processing the data sent through forms is a separate document: the [consent to the processing of personal data](${p('consent')}).`,
        ] },
        { h: 'Changes, law and disputes', body: [
          'We may change these terms; a new version applies from its publication on this page.',
          'These terms are governed by the law of the Russian Federation. Disputes are settled by negotiation or, failing that, in court as provided by the law of the Russian Federation.',
          `Contact: ${mail}.`,
        ] },
      ],
    };
    return {
      title: 'Consent to the processing of personal data',
      description: 'The consent to processing personal data given by sending a form on the HOTLAND site: to whom, what data, why, for how long, and how to withdraw it.',
      parts: [
        { h: 'To whom', body: [
          `By ticking “I agree to the processing of my personal data” in a form on the HOTLAND site and sending the form, I freely, of my own will and in my own interest give ${who}, the “Operator”, my consent to the processing of my personal data on the terms below (Article 9 of Federal Law No. 152-FZ of 27 July 2006 “On Personal Data”, the “Law”).`,
          ruNote,
        ] },
        { h: 'Purpose', body: [
          'To consider and carry out my request (a booking, a call-back, an answer to a question, or a job application) and to contact me about it.',
        ] },
        { h: 'What data', body: [
          'Name; phone number; preferred way of contact; what I put in the form: date and time of the visit, number of guests, occasion, wishes, the text of a question and, for an application, the role I want and what I tell about myself.',
        ] },
        { h: 'What actions', body: [
          'Collection, recording, systematisation, accumulation, storage, clarification (updating, changing), retrieval, use, transfer (provision, access), blocking, deletion and destruction, both automated and manual.',
          'I agree that, to reach the Operator’s managers, my request is passed to the Telegram messenger, whose servers are outside the Russian Federation (a cross-border transfer, Article 12 of the Law).',
          'I agree that the Operator may entrust the processing to 1C-Bitrix LLC (INN 7717586110, address: premises 8-19, floor 13, 2 Entuziastov Boulevard, Moscow 109544), which provides the Operator’s CRM system, Bitrix24; the data is kept on servers in Russia.',
        ] },
        { h: 'Term and withdrawal', body: [
          'The consent is valid until the purpose of processing is achieved, and no longer than 1 year (6 months for a job application) from the date the form was sent.',
          `I may withdraw consent at any time by writing to ${mail} or to: ${addr}. After withdrawal the Operator stops processing and destroys the data within 30 days, unless there is another lawful ground for processing (Article 21(5) of the Law).`,
          `How the Operator processes data and what my rights are is set out in the [privacy policy](${p('privacy')}).`,
        ] },
      ],
    };
  }
}
