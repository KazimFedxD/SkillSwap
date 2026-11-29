using Microsoft.EntityFrameworkCore;
using SkillSwap.Models;

namespace SkillSwap.Data;

public class AppDBContext(DbContextOptions<AppDBContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Skill> Skills => Set<Skill>();

    public async Task<User?> GetUserById(int id) => await Users.FirstOrDefaultAsync(u => u.Id == id);
    public async Task<User?> GetUserByEmail(string email) => await Users.FirstOrDefaultAsync(u => u.Email == email);
    public async Task<Category?> GetCategoryByName(string name) => await Categories.FirstOrDefaultAsync(c => c.Name == name);
    public async Task<Skill?> GetSkillById(int id) => await Skills.FirstOrDefaultAsync(s => s.Id == id);
}