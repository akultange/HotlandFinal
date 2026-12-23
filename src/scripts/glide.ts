// The page's links to its own places glide there. The stylesheet is told so only once the page has loaded: before that it
// would also glide a page that has been gone back to, all the way down to where it was read.
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('glides')));
