module.exports = ({config}) => {
  if (process.env.GLASS_NOTES_GITHUB_PAGES !== '1') return config;
  return {...config, experiments: {...config.experiments, baseUrl: '/glass-note'}};
};
