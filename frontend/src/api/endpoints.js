export const ENDPOINTS = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
    google: '/auth/google',
  },
  users: {
    avatar: (userId) => `/users/${userId}/avatar`,
    group: (userId) => `/users/${userId}/group`,
    meals: (userId) => `/users/${userId}/meals`,
    meal: (userId, mealId) => `/users/${userId}/meals/${mealId}`,
  },
  groups: {
    members: (groupId) => `/groups/${groupId}/members`,
    inviteCode: (groupId) => `/groups/${groupId}/invite-code`,
  },
  meals: {
    list: '/meals',
    byId: (id) => `/meals/${id}`,
    create: '/meals',
  },
  mealPlans: {
    byGroupAndRange: (groupId, from, to) =>
      `/groups/${groupId}/meal-plans?from=${from}&to=${to}`,
    create: (groupId) => `/groups/${groupId}/meal-plans`,
    delete: (groupId, id) => `/groups/${groupId}/meal-plans/${id}`,
    update: (groupId, id) => `/groups/${groupId}/meal-plans/${id}`,
  },
  stash: {
    list: (groupId) => `/groups/${groupId}/stash`,
    item: (groupId, id) => `/groups/${groupId}/stash/${id}`,
  },
  shoppingList: {
    list: (groupId) => `/groups/${groupId}/shopping-list`,
    item: (groupId, id) => `/groups/${groupId}/shopping-list/${id}`,
  },
  purchases: (groupId) => `/groups/${groupId}/purchases`,
  shoppingSuggestions: (groupId) => `/groups/${groupId}/shopping-suggestions`,
}