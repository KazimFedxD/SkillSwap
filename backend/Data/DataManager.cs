using SkillSwap.Models;

namespace SkillSwap.Data;

public class DataManager
{
    private readonly object _lock = new();

    public DataSet<User> Users { get; private set; }
    public DataSet<Category> Categories { get; private set; }
    public DataSet<Skill> Skills { get; private set; }
    public DataSet<Exchange> Exchanges { get; private set; }
    public DataSet<Favour> Favours { get; private set; }
    public DataSet<Review> Reviews { get; private set; }

    public DataManager(IWebHostEnvironment env)
    {
        string folder = Path.Combine(env.ContentRootPath, "Data", "Data");
        
        Console.WriteLine($"DataManager: Loading data from folder: {folder}");

        Users = new DataSet<User>(Path.Combine(folder, "users.json"));
        Categories = new DataSet<Category>(Path.Combine(folder, "categories.json"));
        Skills = new DataSet<Skill>(Path.Combine(folder, "skills.json"));
        Exchanges = new DataSet<Exchange>(Path.Combine(folder, "exchanges.json"));
        Favours = new DataSet<Favour>(Path.Combine(folder, "favours.json"));
        Reviews = new DataSet<Review>(Path.Combine(folder, "reviews.json"));

        SeedCategories();
        FillSkillFromId();
        SyncCategorySkillCounts();
        FillExchangeFromIds();
        FillFavourFromIds();
        FillReviewFromIds();
    }

    private void FillReviewFromIds()
    {
        foreach (var review in Reviews)
        {
            review.Reviewer = Users.FirstOrDefault(u => u.Id == review.ReviewerId) ?? throw new InvalidOperationException($"User with ID '{review.ReviewerId}' does not exist.");
            review.Reviewee = Users.FirstOrDefault(u => u.Id == review.RevieweeId) ?? throw new InvalidOperationException($"User with ID '{review.RevieweeId}' does not exist.");
        }
    }

    private void FillFavourFromIds()
    {
        foreach (var favour in Favours)
        {
            favour.Requester = Users.FirstOrDefault(u => u.Id == favour.RequesterId) ?? throw new InvalidOperationException($"User with ID '{favour.RequesterId}' does not exist.");
            favour.Provider = Users.FirstOrDefault(u => u.Id == favour.ProviderId) ?? throw new InvalidOperationException($"User with ID '{favour.ProviderId}' does not exist.");
            foreach (var item in favour.RequestedItems)
            {
                item.Skill = Skills.FirstOrDefault(s => s.Id == item.SkillId) ?? throw new InvalidOperationException($"Skill with ID '{item.SkillId}' does not exist.");
                item.Provider = Users.FirstOrDefault(u => u.Id == item.ProviderId) ?? throw new InvalidOperationException($"User with ID '{item.ProviderId}' does not exist.");
            }
        }
    }

    private void FillExchangeFromIds()
    {
        foreach (var exchange in Exchanges)
        {
            exchange.Offeror = Users.FirstOrDefault(u => u.Id == exchange.OfferorId) ?? throw new InvalidOperationException($"User with ID '{exchange.OfferorId}' does not exist.");
            exchange.Offeree = Users.FirstOrDefault(u => u.Id == exchange.OffereeId) ?? throw new InvalidOperationException($"User with ID '{exchange.OffereeId}' does not exist.");
            foreach (var offeredItem in exchange.OfferedItems)
            {
                offeredItem.Skill = Skills.FirstOrDefault(s => s.Id == offeredItem.SkillId) ?? throw new InvalidOperationException($"Skill with ID '{offeredItem.SkillId}' does not exist.");
                offeredItem.Provider = Users.FirstOrDefault(u => u.Id == offeredItem.ProviderId) ?? throw new InvalidOperationException($"User with ID '{offeredItem.ProviderId}' does not exist.");
            }
            foreach (var requestedItem in exchange.RequestedItems)
            {
                requestedItem.Skill = Skills.FirstOrDefault(s => s.Id == requestedItem.SkillId) ?? throw new InvalidOperationException($"Skill with ID '{requestedItem.SkillId}' does not exist.");
                requestedItem.Provider = Users.FirstOrDefault(u => u.Id == requestedItem.ProviderId) ?? throw new InvalidOperationException($"User with ID '{requestedItem.ProviderId}' does not exist.");
            }
        }
    }

    private void FillSkillFromId()
    {
        foreach (var skill in Skills)
        {
            skill.User = Users.FirstOrDefault(u => u.Id == skill.UserId) ?? throw new InvalidOperationException($"User with ID '{skill.UserId}' does not exist.");
            skill.Category = Categories.FirstOrDefault(c => c.Id == skill.CategoryId) ?? throw new InvalidOperationException($"Category with ID '{skill.CategoryId}' does not exist.");
        }
    }

    public void SyncCategorySkillCounts()
    {
        bool changed = false;
        foreach (var category in Categories)
        {
            int actualCount = Skills.Count(s => s.CategoryId == category.Id);
            if (category.SkillCount != actualCount)
            {
                category.SkillCount = actualCount;
                changed = true;
            }
        }
        if (changed)
            Categories.Save();
    }

    private void SeedCategories()
    {
        if (Categories.Count == 0)
        {
            var defaultCategories = new List<Category>
            {
                new Category { Name = "Programming", Description = "All programming related skills." },
                new Category { Name = "Design", Description = "Graphic and UI/UX design skills." },
                new Category { Name = "Marketing", Description = "Marketing and sales skills." }
            };

            foreach (var category in defaultCategories)
                Categories.Add(category);
            Categories.Save();
        }
    }

    public void SaveChanges()
    {
        lock (_lock)
        {
            Users.Save();
            Categories.Save();
            Skills.Save();
            Exchanges.Save();
            Favours.Save();
            Reviews.Save();
        }
    }

    public User? GetUserById(int id) => Users.FirstOrDefault(u => u.Id == id);
    public User? GetUserByEmail(string email) => Users.FirstOrDefault(u => u.Email.Equals(email, StringComparison.OrdinalIgnoreCase));

    public Category? GetCategoryById(int id) => Categories.FirstOrDefault(c => c.Id == id);
    public Category? GetCategoryByName(string name) => Categories.FirstOrDefault(c => c.Name.Equals(name, StringComparison.OrdinalIgnoreCase));

    public Skill? GetSkillById(int id) => Skills.FirstOrDefault(s => s.Id == id);
    public Exchange? GetExchangeById(int id) => Exchanges.FirstOrDefault(e => e.Id == id);
    public Favour? GetFavourById(int id) => Favours.FirstOrDefault(f => f.Id == id);
    public Review? GetReviewById(int id) => Reviews.FirstOrDefault(r => r.Id == id);

}
