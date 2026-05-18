export const scrollToSection = (id, offset = 90) => {
  const section = document.getElementById(id);

  if (!section) return;

  const y = section.getBoundingClientRect().top + window.scrollY - offset;

  window.scrollTo({
    top: y,
    behavior: "smooth",
  });
};