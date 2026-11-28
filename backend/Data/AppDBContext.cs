using Microsoft.EntityFrameworkCore;
using SkillSwap.Models;

namespace SkillSwap.Data;

public class AppDBContext(DbContextOptions<AppDBContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
}