using SkillSwap.Models;

namespace SkillSwap.Data;

public class DataManager
{
    private readonly object _lock = new();

    public DataSet<User> Users { get; private set; }

    public DataManager(IWebHostEnvironment env)
    {
        string folder = Path.Combine(env.ContentRootPath, "Data", "Data");
        
        Console.WriteLine($"DataManager: Loading data from folder: {folder}");

        Users = new DataSet<User>(Path.Combine(folder, "users.json"));
    }

    public void SaveChanges()
    {
        lock (_lock)
        {
            Users.Save();
        }
    }

    public User? GetUserById(int id)
    {
            return Users.FirstOrDefault(u => u.Id == id);
    }
    public User? GetUserByEmail(string email)
    {
            return Users.FirstOrDefault(u => u.Email.Equals(email, StringComparison.OrdinalIgnoreCase));
    }


}
