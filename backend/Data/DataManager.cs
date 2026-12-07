using SkillSwap.Models;

namespace SkillSwap.Data;

public class DataManager
{
    private readonly object _lock = new();

    public DataSet<User> Users { get; private set; }
    public DataSet<Category> Categories { get; private set; }
    public DataSet<Skill> Skills { get; private set; }
    public DataSet<Exchange> Exchanges { get; private set; }

    public DataManager(IWebHostEnvironment env)
    {
        string folder = Path.Combine(env.ContentRootPath, "Data", "Data");
        
        Console.WriteLine($"DataManager: Loading data from folder: {folder}");

        Users = new DataSet<User>(Path.Combine(folder, "users.json"));
        Categories = new DataSet<Category>(Path.Combine(folder, "categories.json"));
        Skills = new DataSet<Skill>(Path.Combine(folder, "skills.json"));
        Exchanges = new DataSet<Exchange>(Path.Combine(folder, "exchanges.json"));

        SeedCategories();
        FillSkillFromId();
        //FillExchangeItemsFromIds();
        FillExchangeFromIds();
    }

    // private void FillExchangeItemsFromIds()
    // {
    //     // This method is no longer needed since we're not using ExchangeItems
    //     foreach (var exchangeItem in ExchangeItems)
    //     {
    //         exchangeItem.Exchange = Exchanges.FirstOrDefault(e => e.Id == exchangeItem.ExchangeId) ?? throw new InvalidOperationException($"Exchange with ID '{exchangeItem.ExchangeId}' does not exist.");
    //         exchangeItem.Skill = Skills.FirstOrDefault(s => s.Id == exchangeItem.SkillId) ?? throw new InvalidOperationException($"Skill with ID '{exchangeItem.SkillId}' does not exist.");
    //         exchangeItem.Provider = Users.FirstOrDefault(u => u.Id == exchangeItem.ProviderId) ?? throw new InvalidOperationException($"User with ID '{exchangeItem.ProviderId}' does not exist.");
    //     }
    // }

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
        }
    }

    public User? GetUserById(int id) => Users.FirstOrDefault(u => u.Id == id);
    public User? GetUserByEmail(string email) => Users.FirstOrDefault(u => u.Email.Equals(email, StringComparison.OrdinalIgnoreCase));

    public Category? GetCategoryById(int id) => Categories.FirstOrDefault(c => c.Id == id);
    public Category? GetCategoryByName(string name) => Categories.FirstOrDefault(c => c.Name.Equals(name, StringComparison.OrdinalIgnoreCase));

    public Skill? GetSkillById(int id) => Skills.FirstOrDefault(s => s.Id == id);

}
