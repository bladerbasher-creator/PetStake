const extractRobloxAboutDescription = (profileResponse) => {
    if(profileResponse === null || typeof profileResponse !== 'object' ||
        profileResponse.components === null || typeof profileResponse.components !== 'object' ||
        profileResponse.components.About === null || typeof profileResponse.components.About !== 'object') {
        return null;
    }

    const description = profileResponse.components.About.description;
    return typeof description === 'string' ? description : null;
};

module.exports = extractRobloxAboutDescription;
