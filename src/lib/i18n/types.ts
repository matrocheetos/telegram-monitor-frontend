export type SupportedLocale = 'pt-BR' | 'en-US'

export interface I18nDictionary {
  common: {
    appName: string
    initialSetupBrand: string
    userControlCenter: string
    adminControlCenter: string
    connectedAs: string
    roleUser: string
    roleAdmin: string
    logout: string
    copied: string
    copyUrl: string
    copyServerUrl: string
    serverUrlCopied: string
    copyTopic: string
    copyCoupon: string
    topicCopied: string
    openStore: string
    edit: string
    remove: string
    save: string
    saveChanges: string
    cancel: string
    action: string
    actionsAdmin: string
    date: string
    store: string
    channel: string
    channelTelegramGroup: string
    chatIdUsername: string
    active: string
    administrator: string
    user: string
    badgeAdmin: string
    badgeUser: string
    protected: string
    close: string
  }
  setup: {
    title: string
    username: string
    usernamePlaceholder: string
    password: string
    confirmPassword: string
    submit: string
    passwordMismatch: string
    usernameRequired: string
    passwordMinLength: string
  }
  login: {
    title: string
    username: string
    usernamePlaceholder: string
    password: string
    submit: string
    invalidCredentials: string
  }
  nav: {
    telegramConnection: string
    monitoredChannels: string
    userManagement: string
    myInterests: string
    offersFound: string
  }
  navShort: {
    telegram: string
    channels: string
    users: string
    terms: string
    myTerms: string
    offers: string
    offersFound: string
  }
  dashboard: {
    title: string
    notificationChannel: string
    couponsChannel: string
    serverLabel: string
    addInterestTitle: string
    termFieldLabel: string
    termPlaceholder: string
    exclusionsFieldLabel: string
    exclusionsPlaceholder: string
    maxPriceFieldLabel: string
    maxPricePlaceholder: string
    currencyPrefix: string
    addInterestButton: string
    monitoredTermsTitle: (count: number) => string
    termHeader: string
    rulesHeader: string
    targetPriceHeader: string
    lastAlertHeader: string
    noAlerts: string
    actionHeader: string
    noLimit: string
    upTo: (price: string) => string
    exclusionLabel: string
    freeTokensSynonyms: string
  }
  telegram: {
    title: string
    activeSession: string
    inactiveSession: string
    connectedAccount: (masked: string) => string
    noAccountConnected: string
    pendingAuth: string
    syncedChannels: (count: number) => string
    selectChannels: string
    disconnect: string
    disconnectConfirm: string
    step1: string
    step1Title: string
    apiId: string
    apiIdPlaceholder: string
    apiHash: string
    apiHashPlaceholder: string
    phone: string
    phonePlaceholder: string
    sendOtp: string
    step2: string
    step2Title: string
    code: string
    codeDisabledPlaceholder: string
    twoFactor: string
    twoFactorOptional: string
    securityNoticeTitle: string
    securityNoticeDesc: string
    connectAccount: string
  }
  channels: {
    title: string
    kpiAccount: string
    kpiCoupons: string
    kpiCouponsDesc: (count: number) => string
    kpiProducts: string
    kpiProductsDesc: (count: number) => string
    searchPlaceholder: string
    emptySearch: string
    syncButton: string
    saveButton: string
    colProducts: string
    colCoupons: string
    monitorProducts: string
    ignoreProducts: string
    monitorCoupons: string
    ignoreCoupons: string
  }
  users: {
    title: string
    registerTitle: string
    username: string
    usernamePlaceholder: string
    initialPassword: string
    role: string
    createUser: string
    registeredUsersTitle: (count: number) => string
    colUser: string
    colRole: string
    colPublicChannel: string
    colActiveTerms: string
    termsActiveCount: (count: number) => string
    viewTermsAria: (username: string, count: number) => string
    activeTermsModalBadge: string
    activeTermsModalTitle: (username: string, count: number) => string
    activeTermsEmpty: string
    colCreatedAt: string
    createdAtLabel: (date: string) => string
    resetPassword: string
    deleteUser: string
    deleteUserConfirm: (username: string) => string
  }
  offers: {
    title: string
    tabProducts: (count: number) => string
    tabCoupons: (count: number) => string
    searchPlaceholder: string
    productsTitle: string
    couponsTitle: string
    colOffer: string
    colTerm: string
    colPrice: string
    colCouponCode: string
    colRuleMessage: string
    openLink: string
  }
  emptyState: {
    interests: string
    channels: string
    products: string
    coupons: string
    users: string
    interestsTitle: string
    channelsTitle: string
    productsTitle: string
    couponsTitle: string
    usersTitle: string
    colProductsShort: string
    colCouponsShort: string
  }
  apiErrors: {
    unprocessable: string
    genericError: string
  }
  aria: {
    ntfyInfoButton: string
    mobileMenuButton: string
    languageSelection: string
    mobileQuickNav: string
    navigationMenu: string
    closeMenu: string
    sidebarNavigation: string
    clearSearch: string
    searchChannels: string
    searchOffers: string
  }
  ntfyModal: {
    badgeUser: (username: string) => string
    badgeCoupons: string
    titleProduct: string
    titleCoupon: string
    aboutProductTitle: (topic: string) => string
    aboutProductDesc: string
    aboutCouponTitle: (topic: string) => string
    aboutCouponDesc: string
    step1Title: string
    androidBtn: string
    androidUrl: string
    iosBtn: string
    iosUrl: string
    step2Title: string
    serverWarning: string
    optionATitle: string
    optionAStep1: string
    optionAStep2: (topic: string, otherTopic: string) => string
    optionBTitle: string
    optionBDesc: (topic: string, otherTopic: string) => string
    serverLabel: (url: string) => string
    topicLabel: (topic: string) => string
    alsoAvailableCoupon: (topic: string) => string
    alsoAvailableProduct: (topic: string) => string
    doneBtn: string
  }
  pwa: {
    updateTitle: string
    updateDescription: string
    updateAction: string
    updateLater: string
    installButton: string
    installButtonAria: string
    iosModalBadge: string
    iosModalTitle: string
    iosStep1: string
    iosStep2: string
    iosStep3: string
    iosModalDone: string
  }
}
